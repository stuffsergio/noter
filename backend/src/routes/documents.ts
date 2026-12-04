import type { Prisma } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { AppError } from "../errors.js";
import { compactDocuments, placeDocument } from "../ordering.js";
import {
  createDocumentSchema,
  parseBody,
  requireResourceId,
  updateDocumentSchema,
} from "../schemas.js";
import { toDocument } from "../serialize.js";
import { requireUser } from "../session.js";

const missingDocument = "No se ha encontrado el documento.";
const missingFolder = "No se ha encontrado la carpeta.";
const ONE_MB = 1024 * 1024;

export const EMPTY_DOCUMENT: Prisma.InputJsonValue = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export async function documentRoutes(app: FastifyInstance) {
  app.post("/documents", async (request, reply) => {
    const user = requireUser(request);
    const input = parseBody(createDocumentSchema, request.body);
    const folderId = input.folderId ?? null;

    const document = await prisma.$transaction(async (tx) => {
      if (folderId) {
        const folder = await tx.folder.findFirst({
          where: { id: folderId, userId: user.id },
          select: { id: true },
        });
        if (!folder) throw new AppError(404, "NOT_FOUND", missingFolder);
      }
      const max = await tx.document.aggregate({
        where: { userId: user.id, folderId },
        _max: { position: true },
      });
      return tx.document.create({
        data: {
          userId: user.id,
          folderId,
          title: input.title ?? "Sin título",
          position: (max._max.position ?? -1) + 1,
          content: EMPTY_DOCUMENT,
        },
      });
    });

    return reply.status(201).send({ document: toDocument(document, true) });
  });

  app.get<{ Params: { id: string } }>("/documents/:id", async (request) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const document = await prisma.document.findFirst({ where: { id, userId: user.id } });
    if (!document) throw new AppError(404, "NOT_FOUND", missingDocument);
    return { document: toDocument(document, true) };
  });

  app.patch<{ Params: { id: string } }>(
    "/documents/:id",
    { bodyLimit: ONE_MB },
    async (request) => {
      const user = requireUser(request);
      const id = requireResourceId(request.params.id, missingDocument);
      const input = parseBody(updateDocumentSchema, request.body);

      const updated = await prisma.$transaction(async (tx) => {
        const current = await tx.document.findFirst({ where: { id, userId: user.id } });
        if (!current) throw new AppError(404, "NOT_FOUND", missingDocument);

        const nextFolderId = input.folderId === undefined ? current.folderId : input.folderId;
        const folderChanged = nextFolderId !== current.folderId;

        if (folderChanged && nextFolderId) {
          const folder = await tx.folder.findFirst({
            where: { id: nextFolderId, userId: user.id },
            select: { id: true },
          });
          if (!folder) throw new AppError(404, "NOT_FOUND", missingFolder);
        }

        const data: Prisma.DocumentUncheckedUpdateInput = {};
        if (input.title !== undefined) data.title = input.title;
        if (input.content !== undefined) data.content = input.content as Prisma.InputJsonValue;
        if (folderChanged) data.folderId = nextFolderId;

        if (Object.keys(data).length > 0) {
          await tx.document.update({ where: { id: current.id }, data });
        }

        if (folderChanged) {
          await compactDocuments(tx, user.id, current.folderId);
        }
        if (folderChanged || input.position !== undefined) {
          await placeDocument(tx, user.id, nextFolderId, current.id, input.position);
        }

        return tx.document.findFirstOrThrow({
          where: { id: current.id },
          select: { id: true, updatedAt: true },
        });
      });

      return {
        document: {
          id: updated.id,
          updatedAt: updated.updatedAt.toISOString(),
        },
      };
    },
  );

  app.delete<{ Params: { id: string } }>("/documents/:id", async (request, reply) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const deleted = await prisma.document.deleteMany({ where: { id, userId: user.id } });
    if (deleted.count === 0) throw new AppError(404, "NOT_FOUND", missingDocument);
    return reply.status(204).send();
  });
}
