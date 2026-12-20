import { delay, readDb, requireUser } from "./db";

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

function collapseLine(text) {
  return text.replace(/\s+/g, " ").trim();
}

function textFromTipTap(node) {
  const parts = [];
  walkTipTap(node, parts);
  return parts.join("");
}

function walkTipTap(node, parts) {
  if (!node || typeof node !== "object") return;
  if (typeof node.text === "string") {
    parts.push(node.text);
    return;
  }
  if (node.type === "hardBreak") {
    parts.push("\n");
    return;
  }
  if (Array.isArray(node.content)) {
    for (const child of node.content) walkTipTap(child, parts);
  }
  if (node.type && BLOCK_TYPES.has(node.type)) parts.push("\n");
}

function previewAround(text, query) {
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

function matches(text, query) {
  return text.toLowerCase().includes(query.toLowerCase());
}

function accessibleDocuments(db, user) {
  const owned = db.documents.filter((document) => document.userId === user.id);
  const ownedIds = new Set(owned.map((document) => document.id));
  const sharedIds = new Set(
    (db.members ?? []).filter((item) => item.userId === user.id).map((item) => item.documentId),
  );
  const shared = db.documents.filter(
    (document) => sharedIds.has(document.id) && !ownedIds.has(document.id),
  );
  return [...owned, ...shared];
}

export async function searchDocuments(q) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const query = typeof q === "string" ? q.trim() : "";
  if (query.length < MIN_QUERY) return [];

  const hits = [];
  for (const document of accessibleDocuments(db, user)) {
    const body = textFromTipTap(document.content);
    const titleHit = matches(document.title ?? "", query);
    const bodyHit = matches(body, query);
    if (!titleHit && !bodyHit) continue;
    hits.push({
      id: document.id,
      title: document.title,
      preview: previewAround(bodyHit ? body : body || document.title, query),
      updatedAt: document.updatedAt,
    });
  }

  hits.sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)));
  return hits.slice(0, MAX_RESULTS).map(({ id, title, preview }) => ({ id, title, preview }));
}
