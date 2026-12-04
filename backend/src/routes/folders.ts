import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { AppError } from "../errors.js";
import { compactFolders, folderMoveIsInvalid, placeFolder } from "../ordering.js";
import { createFolderSchema, parseBody, requireResourceId, updateFolderSchema } from "../schemas.js";
import { toFolder } from "../serialize.js";
import { requireUser } from "../session.js";

const missingFolder = "No se ha encontrado la carpeta.";

async function nextFolderPosition(
  userId: string,
  parentId: string | null,
  db: Pick<typeof prisma, "folder"> = prisma,
) {
  const max = await db.folder.aggregate({
    where: { userId, parentId },
    _max: { position: true },
  });
  return (max._max.position ?? -1) + 1;
}

export async function folderRoutes(app: FastifyInstance) {
  app.post("/folders", async (request, reply) => {
    const user = requireUser(request);
    const input = parseBody(createFolderSchema, request.body);
    const parentId = input.parentId ?? null;

    const folder = await prisma.$transaction(async (tx) => {
      if (parentId) {
        const parent = await tx.folder.findFirst({
          where: { id: parentId, userId: user.id },
          select: { id: true },
        });
        if (!parent) throw new AppError(404, "NOT_FOUND", missingFolder);
      }
      const position = await nextFolderPosition(user.id, parentId, tx);
      return tx.folder.create({
        data: { userId: user.id, parentId, name: input.name, position },
      });
    });

    return reply.status(201).send({ folder: toFolder(folder) });
  });

  app.patch<{ Params: { id: string } }>("/folders/:id", async (request) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingFolder);
    const input = parseBody(updateFolderSchema, request.body);

    const folder = await prisma.$transaction(async (tx) => {
      const current = await tx.folder.findFirst({ where: { id, userId: user.id } });
      if (!current) throw new AppError(404, "NOT_FOUND", missingFolder);

      const nextParentId = input.parentId === undefined ? current.parentId : input.parentId;
      const parentChanged = nextParentId !== current.parentId;
      const nameChanged = input.name !== undefined && input.name !== current.name;

      if (parentChanged && nextParentId) {
        const parent = await tx.folder.findFirst({
          where: { id: nextParentId, userId: user.id },
          select: { id: true },
        });
        if (!parent) throw new AppError(404, "NOT_FOUND", missingFolder);
        const all = await tx.folder.findMany({
          where: { userId: user.id },
          select: { id: true, parentId: true },
        });
        if (folderMoveIsInvalid(all, current.id, nextParentId)) {
          throw new AppError(400, "INVALID_MOVE", "No puedes mover una carpeta dentro de sí misma.");
        }
      }

      if (parentChanged) {
        await tx.folder.update({
          where: { id: current.id },
          data: {
            parentId: nextParentId,
            ...(nameChanged ? { name: input.name } : {}),
          },
        });
        await compactFolders(tx, user.id, current.parentId);
      } else if (nameChanged) {
        await tx.folder.update({
          where: { id: current.id },
          data: { name: input.name },
        });
      }

      if (parentChanged || input.position !== undefined) {
        await placeFolder(tx, user.id, nextParentId, current.id, input.position);
      }

      return tx.folder.findFirstOrThrow({ where: { id: current.id } });
    });

    return { folder: toFolder(folder) };
  });

  app.delete<{ Params: { id: string } }>("/folders/:id", async (request, reply) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingFolder);
    const deleted = await prisma.folder.deleteMany({ where: { id, userId: user.id } });
    if (deleted.count === 0) throw new AppError(404, "NOT_FOUND", missingFolder);
    return reply.status(204).send();
  });
}
