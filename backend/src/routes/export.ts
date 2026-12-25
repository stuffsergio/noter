import { createRequire } from "node:module";
import { PassThrough } from "node:stream";

const require = createRequire(import.meta.url);
type ArchiverFactory = (
  format: string,
  options?: import("archiver").ArchiverOptions,
) => import("archiver").Archiver;
const archiver = require("archiver") as ArchiverFactory;
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db.js";
import { AppError } from "../errors.js";
import { disambiguateFileStems, sanitizeFileStem, zipEntryPath } from "../markdown/filename.js";
import { resolveTipTapJson } from "../markdown/document-content.js";
import { tiptapToMarkdown } from "../markdown/tiptap-to-markdown.js";
import { parseBody, requireResourceId } from "../schemas.js";
import { requireUser } from "../session.js";

const missingDocument = "No se ha encontrado el documento.";
const nothingToExport = "No hay notas para exportar.";
const SHARED_ROOT = "Compartidos conmigo";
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

function folderSegments(folderId: string | null, folders: FolderRow[]) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const segments: string[] = [];
  let current = folderId;
  const seen = new Set<string>();
  while (current && !seen.has(current)) {
    seen.add(current);
    const folder = byId.get(current);
    if (!folder) break;
    segments.unshift(folder.name);
    current = folder.parentId;
  }
  return segments;
}

function markdownFilename(stem: string) {
  return `${stem}.md`;
}

function buildZipEntries(
  documents: ExportDocument[],
  folders: FolderRow[],
): Array<{ path: string; content: string }> {
  const owned = documents.filter((document) => document.owned);
  const shared = documents.filter((document) => !document.owned);

  const entries: Array<{ path: string; content: string }> = [];

  const ownedByFolder = new Map<string | null, ExportDocument[]>();
  for (const document of owned) {
    const key = document.folderId;
    const list = ownedByFolder.get(key) ?? [];
    list.push(document);
    ownedByFolder.set(key, list);
  }

  for (const [folderId, group] of ownedByFolder) {
    const stems = disambiguateFileStems(group.map((document) => document.title));
    group.forEach((document, index) => {
      const dir = folderSegments(folderId, folders);
      const path = zipEntryPath([...dir, markdownFilename(stems[index]!)]);
      const json = resolveTipTapJson(document, undefined);
      entries.push({ path, content: tiptapToMarkdown(json) });
    });
  }

  if (shared.length > 0) {
    const stems = disambiguateFileStems(shared.map((document) => document.title));
    shared.forEach((document, index) => {
      const path = zipEntryPath([SHARED_ROOT, markdownFilename(stems[index]!)]);
      const json = resolveTipTapJson(document, undefined);
      entries.push({ path, content: tiptapToMarkdown(json) });
    });
  }

  return entries;
}

async function zipStream(entries: Array<{ path: string; content: string }>) {
  const stream = new PassThrough();
  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.on("error", (error: Error) => stream.destroy(error));
  archive.pipe(stream);
  for (const entry of entries) archive.append(entry.content, { name: entry.path });
  void archive.finalize();
  return stream;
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
      reply.header("Content-Disposition", `attachment; filename="${filename}"`);
      return markdown;
    },
  );

  app.get("/export/markdown", async (request, reply) => {
    const user = requireUser(request);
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

    const entries = buildZipEntries(documents, folders);
    const stamp = new Date().toISOString().slice(0, 10);
    reply.header("Content-Type", "application/zip");
    reply.header("Content-Disposition", `attachment; filename="noter-export-${stamp}.zip"`);
    return reply.send(await zipStream(entries));
  });
}