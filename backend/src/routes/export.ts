import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { prisma } from "../db.js";
import { AppError } from "../errors.js";
import { attachmentContentDisposition } from "../markdown/content-disposition.js";
import {
  SHARED_EXPORT_FOLDER,
  disambiguateFileStems,
  ensureUniqueZipPaths,
  sanitizeFileStem,
  zipEntryPath,
  disambiguateFolderNames,
} from "../markdown/filename.js";
import { resolveTipTapJson } from "../markdown/document-content.js";
import { zipEntries } from "../markdown/export-zip.js";
import { tiptapToMarkdown } from "../markdown/tiptap-to-markdown.js";
import { parseBody, requireResourceId } from "../schemas.js";
import { requireUser } from "../session.js";

const missingDocument = "No se ha encontrado el documento.";
const nothingToExport = "No hay notas para exportar.";
const ONE_MB = 1024 * 1024;

const exportBodySchema = z
  .object({
    content: z
      .custom<Record<string, unknown>>(
        (value) =>
          value === undefined ||
          (typeof value === "object" &&
            value !== null &&
            !Array.isArray(value) &&
            (value as { type?: unknown }).type === "doc"),
        { message: "El contenido no es válido." },
      )
      .optional(),
  })
  .strict();

const zipExportBodySchema = z
  .object({
    contentByDocumentId: z
      .record(
        z.string().uuid(),
        z.custom<Record<string, unknown>>(
          (value) =>
            typeof value === "object" &&
            value !== null &&
            !Array.isArray(value) &&
            (value as { type?: unknown }).type === "doc",
          { message: "El contenido no es válido." },
        ),
      )
      .optional(),
  })
  .strict();

type FolderRow = { id: string; name: string; parentId: string | null };

type ExportDocument = {
  id: string;
  title: string;
  folderId: string | null;
  content: unknown;
  yjsState: Uint8Array | Buffer | null;
  owned: boolean;
};

async function loadDocumentAccess(documentId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      id: true,
      title: true,
      userId: true,
      content: true,
      yjsState: true,
    },
  });
  if (!document) return null;
  if (document.userId === userId) return { document, role: "owner" as const };
  const membership = await prisma.documentMember.findUnique({
    where: { documentId_userId: { documentId, userId } },
    select: { role: true },
  });
  if (!membership) return null;
  return { document, role: membership.role === "viewer" ? "viewer" : "editor" };
}

function folderPathById(folders: FolderRow[]) {
  const byParent = new Map<string | null, FolderRow[]>();
  for (const folder of folders) {
    const list = byParent.get(folder.parentId) ?? [];
    list.push(folder);
    byParent.set(folder.parentId, list);
  }
  const paths = new Map<string, string[]>();

  function walk(parentId: string | null, prefix: string[]) {
    const children = byParent.get(parentId) ?? [];
    const names = disambiguateFolderNames(children.map((child) => child.name));
    children.forEach((child, index) => {
      const next = [...prefix, names[index]!];
      paths.set(child.id, next);
      walk(child.id, next);
    });
  }
  walk(null, []);
  return paths;
}

function markdownFilename(stem: string) {
  return `${stem}.md`;
}

function buildZipEntries(
  documents: ExportDocument[],
  folders: FolderRow[],
  contentOverrides?: Record<string, Record<string, unknown>>,
): Array<{ path: string; content: string }> {
  const owned = documents.filter((document) => document.owned);
  const shared = documents.filter((document) => !document.owned);
  const folderPaths = folderPathById(folders);

  const entries: Array<{ path: string; content: string }> = [];

  const ownedByFolder = new Map<string | null, ExportDocument[]>();
  for (const document of owned) {
    const list = ownedByFolder.get(document.folderId) ?? [];
    list.push(document);
    ownedByFolder.set(document.folderId, list);
  }

  for (const [folderId, group] of ownedByFolder) {
    const stems = disambiguateFileStems(group.map((document) => document.title));
    const dir = folderId ? (folderPaths.get(folderId) ?? []) : [];
    group.forEach((document, index) => {
      const path = zipEntryPath([...dir, markdownFilename(stems[index]!)]);
      const json = resolveTipTapJson(document, contentOverrides?.[document.id]);
      entries.push({ path, content: tiptapToMarkdown(json) });
    });
  }

  if (shared.length > 0) {
    const stems = disambiguateFileStems(shared.map((document) => document.title));
    shared.forEach((document, index) => {
      const path = zipEntryPath([SHARED_EXPORT_FOLDER, markdownFilename(stems[index]!)]);
      const json = resolveTipTapJson(document, contentOverrides?.[document.id]);
      entries.push({ path, content: tiptapToMarkdown(json) });
    });
  }

  return ensureUniqueZipPaths(entries);
}

export async function exportRoutes(app: FastifyInstance) {
  app.post<{ Params: { id: string } }>(
    "/documents/:id/export/markdown",
    { bodyLimit: ONE_MB },
    async (request, reply) => {
      const user = requireUser(request);
      const id = requireResourceId(request.params.id, missingDocument);
      const body = parseBody(exportBodySchema, request.body ?? {});
      const access = await loadDocumentAccess(id, user.id);
      if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);

      const json = resolveTipTapJson(access.document, body.content);
      const markdown = tiptapToMarkdown(json);
      const filename = markdownFilename(sanitizeFileStem(access.document.title));
      reply.header("Content-Type", "text/markdown; charset=utf-8");
      reply.header("Content-Disposition", attachmentContentDisposition(filename));
      return markdown;
    },
  );

  async function sendMarkdownZip(
    user: { id: string },
    reply: FastifyReply,
    contentOverrides?: Record<string, Record<string, unknown>>,
  ) {
    const [folders, owned, memberships] = await Promise.all([
      prisma.folder.findMany({
        where: { userId: user.id },
        select: { id: true, name: true, parentId: true },
      }),
      prisma.document.findMany({
        where: { userId: user.id },
        select: {
          id: true,
          title: true,
          folderId: true,
          content: true,
          yjsState: true,
        },
      }),
      prisma.documentMember.findMany({
        where: { userId: user.id },
        select: {
          document: {
            select: {
              id: true,
              title: true,
              folderId: true,
              content: true,
              yjsState: true,
              userId: true,
            },
          },
        },
      }),
    ]);

    const ownedIds = new Set(owned.map((document) => document.id));
    const documents: ExportDocument[] = [
      ...owned.map((document) => ({ ...document, owned: true })),
      ...memberships
        .filter((membership) => !ownedIds.has(membership.document.id))
        .map((membership) => ({ ...membership.document, owned: false })),
    ];

    if (documents.length === 0) {
      throw new AppError(404, "NOT_FOUND", nothingToExport);
    }

    const entries = buildZipEntries(documents, folders, contentOverrides);
    const stamp = new Date().toISOString().slice(0, 10);
    reply.header("Content-Type", "application/zip");
    reply.header(
      "Content-Disposition",
      attachmentContentDisposition(`noter-export-${stamp}.zip`),
    );
    return reply.send(await zipEntries(entries));
  }

  app.get("/export/markdown", async (request, reply) =>
    sendMarkdownZip(requireUser(request), reply),
  );

  app.post(
    "/export/markdown",
    { bodyLimit: ONE_MB },
    async (request, reply) => {
      const body = parseBody(zipExportBodySchema, request.body);
      return sendMarkdownZip(requireUser(request), reply, body.contentByDocumentId);
    },
  );
}