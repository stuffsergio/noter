import type { FastifyInstance } from "fastify";
import { applyUpdate, Doc, XmlElement, XmlFragment, XmlText } from "yjs";
import { prisma } from "../db.js";
import { requireUser } from "../session.js";

const MIN_QUERY = 2;
const MAX_RESULTS = 20;
const PREVIEW_RADIUS = 42;
const PREVIEW_MAX = 120;

const BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "blockquote",
  "codeBlock",
  "listItem",
  "taskItem",
  "bulletList",
  "orderedList",
  "taskList",
  "horizontalRule",
]);

type SearchHit = {
  id: string;
  title: string;
  preview: string;
};

type SearchableDocument = {
  id: string;
  title: string;
  content: unknown;
  yjsState: Uint8Array | Buffer | null;
  updatedAt: Date;
};

function queryFrom(value: unknown) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value) && typeof value[0] === "string") return value[0].trim();
  return "";
}

function collapseLine(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function textFromTipTap(node: unknown): string {
  const parts: string[] = [];
  walkTipTap(node, parts);
  return parts.join("");
}

function walkTipTap(node: unknown, parts: string[]) {
  if (!node || typeof node !== "object") return;
  const value = node as { type?: string; text?: string; content?: unknown[] };
  if (typeof value.text === "string") {
    parts.push(value.text);
    return;
  }
  if (value.type === "hardBreak") {
    parts.push("\n");
    return;
  }
  if (Array.isArray(value.content)) {
    for (const child of value.content) walkTipTap(child, parts);
  }
  if (value.type && BLOCK_TYPES.has(value.type)) parts.push("\n");
}

function textFromXml(node: XmlFragment | XmlElement | XmlText | unknown): string {
  if (node instanceof XmlText) {
    return node
      .toDelta()
      .map((op: { insert?: unknown }) => (typeof op.insert === "string" ? op.insert : ""))
      .join("");
  }
  if (node instanceof XmlElement || node instanceof XmlFragment) {
    const chunks: string[] = [];
    node.forEach((child) => {
      chunks.push(textFromXml(child));
    });
    const joined = chunks.join("");
    return node instanceof XmlElement ? `${joined}\n` : joined;
  }
  return "";
}

function bytesOf(value: Uint8Array | Buffer | null | undefined) {
  if (!value || value.length === 0) return null;
  return value instanceof Uint8Array ? value : new Uint8Array(value);
}

function textFromYjs(state: Uint8Array) {
  const ydoc = new Doc();
  try {
    applyUpdate(ydoc, state);
    return textFromXml(ydoc.getXmlFragment("default"));
  } finally {
    ydoc.destroy();
  }
}

function documentText(document: SearchableDocument) {
  const state = bytesOf(document.yjsState);
  if (state) {
    try {
      return textFromYjs(state);
    } catch {
      return textFromTipTap(document.content);
    }
  }
  return textFromTipTap(document.content);
}

function previewAround(text: string, query: string) {
  const line = collapseLine(text);
  if (!line) return "";
  const index = line.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) {
    return line.length > PREVIEW_MAX ? `${line.slice(0, PREVIEW_MAX)}…` : line;
  }
  const start = Math.max(0, index - PREVIEW_RADIUS);
  const end = Math.min(line.length, index + query.length + PREVIEW_RADIUS);
  let preview = line.slice(start, end);
  if (start > 0) preview = `…${preview}`;
  if (end < line.length) preview = `${preview}…`;
  return preview;
}

function matches(text: string, query: string) {
  return text.toLowerCase().includes(query.toLowerCase());
}

export async function searchRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { q?: string | string[] } }>("/search", async (request) => {
    const user = requireUser(request);
    const query = queryFrom(request.query.q);
    if (query.length < MIN_QUERY) return [];

    const [owned, memberships] = await Promise.all([
      prisma.document.findMany({
        where: { userId: user.id },
        select: {
          id: true,
          title: true,
          content: true,
          yjsState: true,
          updatedAt: true,
        },
      }),
      prisma.documentMember.findMany({
        where: { userId: user.id },
        select: {
          document: {
            select: {
              id: true,
              title: true,
              content: true,
              yjsState: true,
              updatedAt: true,
              userId: true,
            },
          },
        },
      }),
    ]);

    const ownedIds = new Set(owned.map((document) => document.id));
    const documents: SearchableDocument[] = [
      ...owned,
      ...memberships
        .filter((membership) => !ownedIds.has(membership.document.id))
        .map((membership) => membership.document),
    ];

    const hits: Array<SearchHit & { updatedAt: Date }> = [];
    for (const document of documents) {
      const body = documentText(document);
      const titleHit = matches(document.title, query);
      const bodyHit = matches(body, query);
      if (!titleHit && !bodyHit) continue;
      hits.push({
        id: document.id,
        title: document.title,
        preview: previewAround(bodyHit ? body : body || document.title, query),
        updatedAt: document.updatedAt,
      });
    }

    hits.sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime());
    return hits.slice(0, MAX_RESULTS).map(({ id, title, preview }) => ({ id, title, preview }));
  });
}
