import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { AppError, isUniqueViolation } from "../errors.js";
import { compactDocuments, placeDocument } from "../ordering.js";
import {
  addDocumentMemberSchema,
  createDocumentSchema,
  documentInviteSchema,
  parseBody,
  requireInviteToken,
  requireResourceId,
  updateDocumentMemberSchema,
  updateDocumentSchema,
} from "../schemas.js";
import { toAccessibleDocument, toDocument, toMemberUser, type AccessRole } from "../serialize.js";
import { hashToken, requireUser } from "../session.js";

const missingDocument = "No se ha encontrado el documento.";
const missingFolder = "No se ha encontrado la carpeta.";
const missingAccount = "No hay ninguna cuenta con ese usuario o email.";
const missingInvite = "Esta invitación no es válida.";
const alreadyMember = "Esa persona ya tiene acceso.";
const shareWithSelf = "No puedes compartirlo contigo.";
const cannotShare = "Solo quien creó el documento puede compartirlo.";
const cannotChangeRole = "Solo quien creó el documento puede cambiar el acceso.";
const cannotRemoveMember = "Solo quien creó el documento puede quitar el acceso.";
const cannotRemoveOwner = "No puedes quitar a quien creó el documento.";
const cannotMove = "Solo quien creó el documento puede moverlo.";
const cannotDelete = "Solo quien creó el documento puede eliminarlo.";
const cannotEdit = "Solo lectura: no puedes modificar este documento.";
const cannotManageInvite = "Solo quien creó el documento puede gestionar el enlace.";
const ONE_MB = 1024 * 1024;

type AccessDb = Prisma.TransactionClient;
type MemberRole = "editor" | "viewer";

export const EMPTY_DOCUMENT: Prisma.InputJsonValue = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

function asMemberRole(role: string): MemberRole {
  return role === "viewer" ? "viewer" : "editor";
}

function isGuest(role: AccessRole) {
  return role === "editor" || role === "viewer";
}

async function loadDocumentAccess(db: AccessDb, documentId: string, userId: string) {
  const document = await db.document.findUnique({ where: { id: documentId } });
  if (!document) return null;
  if (document.userId === userId) return { document, role: "owner" as const };
  const membership = await db.documentMember.findUnique({
    where: { documentId_userId: { documentId, userId } },
    select: { role: true },
  });
  if (!membership) return null;
  return { document, role: asMemberRole(membership.role) };
}

async function documentIsShared(db: AccessDb, documentId: string) {
  const count = await db.documentMember.count({ where: { documentId } });
  return count > 0;
}

function newInviteToken() {
  return randomBytes(32).toString("base64url");
}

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

  app.get<{ Params: { token: string } }>("/invites/:token", async (request) => {
    const user = requireUser(request);
    const token = requireInviteToken(request.params.token, missingInvite);
    const invite = await prisma.documentInvite.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        document: {
          select: {
            id: true,
            title: true,
            userId: true,
            user: { select: { id: true, name: true, username: true } },
          },
        },
      },
    });
    if (!invite) throw new AppError(404, "NOT_FOUND", missingInvite);

    const access = await loadDocumentAccess(prisma, invite.document.id, user.id);
    return {
      invite: {
        documentId: invite.document.id,
        title: invite.document.title,
        role: asMemberRole(invite.role),
        owner: toMemberUser(invite.document.user),
        alreadyMember: Boolean(access),
        currentRole: access?.role ?? null,
      },
    };
  });

  app.post<{ Params: { token: string } }>("/invites/:token", async (request, reply) => {
    const user = requireUser(request);
    const token = requireInviteToken(request.params.token, missingInvite);

    const result = await prisma.$transaction(async (tx) => {
      const invite = await tx.documentInvite.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { document: true },
      });
      if (!invite) throw new AppError(404, "NOT_FOUND", missingInvite);

      const access = await loadDocumentAccess(tx, invite.document.id, user.id);
      if (access) {
        return { document: invite.document, role: access.role, created: false };
      }

      const member = await tx.documentMember.create({
        data: {
          documentId: invite.document.id,
          userId: user.id,
          role: asMemberRole(invite.role),
        },
      });
      return { document: invite.document, role: asMemberRole(member.role), created: true };
    });

    return reply.status(result.created ? 201 : 200).send({
      document: {
        id: result.document.id,
        title: result.document.title,
        role: result.role,
      },
    });
  });

  app.get<{ Params: { id: string } }>("/documents/:id", async (request) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const access = await loadDocumentAccess(prisma, id, user.id);
    if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
    const shared = isGuest(access.role) ? true : await documentIsShared(prisma, id);
    const stored = await prisma.$queryRaw<Array<{ yjs_state: Buffer | null }>>`
      SELECT yjs_state FROM documents WHERE id = ${id}
    `;
    const yjsState = stored[0]?.yjs_state;
    return {
      document: {
        ...toAccessibleDocument(access.document, { role: access.role, shared }, true),
        hasYjs: Boolean(yjsState && yjsState.length > 0),
      },
    };
  });

  app.patch<{ Params: { id: string } }>(
    "/documents/:id",
    { bodyLimit: ONE_MB },
    async (request) => {
      const user = requireUser(request);
      const id = requireResourceId(request.params.id, missingDocument);
      const input = parseBody(updateDocumentSchema, request.body);

      const updated = await prisma.$transaction(async (tx) => {
        const access = await loadDocumentAccess(tx, id, user.id);
        if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
        const current = access.document;

        if (access.role === "viewer") {
          throw new AppError(403, "FORBIDDEN", cannotEdit);
        }

        if (access.role === "editor") {
          if (input.folderId !== undefined || input.position !== undefined) {
            throw new AppError(403, "FORBIDDEN", cannotMove);
          }
          const data: Prisma.DocumentUncheckedUpdateInput = {};
          if (input.title !== undefined) data.title = input.title;
          if (input.content !== undefined) data.content = input.content as Prisma.InputJsonValue;
          if (Object.keys(data).length > 0) {
            await tx.document.update({ where: { id: current.id }, data });
          }
          return tx.document.findFirstOrThrow({
            where: { id: current.id },
            select: { id: true, updatedAt: true },
          });
        }

        const nextFolderId = input.folderId === undefined ? current.folderId : input.folderId;
        const folderChanged = nextFolderId !== current.folderId;

        if (folderChanged && nextFolderId) {
          const folder = await tx.folder.findFirst({
            where: { id: nextFolderId, userId: current.userId },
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
          await compactDocuments(tx, current.userId, current.folderId);
        }
        if (folderChanged || input.position !== undefined) {
          await placeDocument(tx, current.userId, nextFolderId, current.id, input.position);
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
    const access = await loadDocumentAccess(prisma, id, user.id);
    if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
    if (access.role !== "owner") throw new AppError(403, "FORBIDDEN", cannotDelete);
    const deleted = await prisma.document.deleteMany({ where: { id, userId: user.id } });
    if (deleted.count === 0) throw new AppError(404, "NOT_FOUND", missingDocument);
    return reply.status(204).send();
  });

  app.post<{ Params: { id: string } }>("/documents/:id/members", async (request, reply) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const input = parseBody(addDocumentMemberSchema, request.body);

    let member;
    try {
      member = await prisma.$transaction(async (tx) => {
        const access = await loadDocumentAccess(tx, id, user.id);
        if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
        if (access.role !== "owner") throw new AppError(403, "FORBIDDEN", cannotShare);

        const account = await tx.user.findUnique({
          where: "username" in input ? { username: input.username } : { email: input.email },
          select: { id: true, name: true, username: true },
        });
        if (!account) throw new AppError(404, "NOT_FOUND", missingAccount);
        if (account.id === access.document.userId) {
          throw new AppError(400, "VALIDATION_ERROR", shareWithSelf);
        }

        const existing = await tx.documentMember.findUnique({
          where: { documentId_userId: { documentId: id, userId: account.id } },
          select: { id: true },
        });
        if (existing) throw new AppError(409, "ALREADY_MEMBER", alreadyMember);

        return tx.documentMember.create({
          data: { documentId: id, userId: account.id, role: input.role ?? "editor" },
          select: {
            role: true,
            createdAt: true,
            user: { select: { id: true, name: true, username: true } },
          },
        });
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new AppError(409, "ALREADY_MEMBER", alreadyMember);
      throw error;
    }

    return reply.status(201).send({
      member: {
        user: toMemberUser(member.user),
        role: asMemberRole(member.role),
        createdAt: member.createdAt.toISOString(),
      },
    });
  });

  app.get<{ Params: { id: string } }>("/documents/:id/members", async (request) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const access = await loadDocumentAccess(prisma, id, user.id);
    if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);

    const [ownerUser, members] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: access.document.userId },
        select: { id: true, name: true, username: true },
      }),
      prisma.documentMember.findMany({
        where: { documentId: id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          role: true,
          createdAt: true,
          user: { select: { id: true, name: true, username: true } },
        },
      }),
    ]);

    return {
      members: [
        { user: toMemberUser(ownerUser), role: "owner" as const },
        ...members
          .filter((member) => member.user.id !== ownerUser.id)
          .map((member) => ({
            user: toMemberUser(member.user),
            role: asMemberRole(member.role),
            createdAt: member.createdAt.toISOString(),
          })),
      ],
    };
  });

  app.patch<{ Params: { id: string; userId: string } }>(
    "/documents/:id/members/:userId",
    async (request) => {
      const user = requireUser(request);
      const id = requireResourceId(request.params.id, missingDocument);
      const memberUserId = requireResourceId(request.params.userId, missingDocument);
      const input = parseBody(updateDocumentMemberSchema, request.body);

      const member = await prisma.$transaction(async (tx) => {
        const access = await loadDocumentAccess(tx, id, user.id);
        if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
        if (access.role !== "owner") throw new AppError(403, "FORBIDDEN", cannotChangeRole);
        if (memberUserId === access.document.userId) {
          throw new AppError(400, "VALIDATION_ERROR", cannotRemoveOwner);
        }
        const existing = await tx.documentMember.findUnique({
          where: { documentId_userId: { documentId: id, userId: memberUserId } },
          select: { id: true },
        });
        if (!existing) throw new AppError(404, "NOT_FOUND", missingDocument);
        return tx.documentMember.update({
          where: { id: existing.id },
          data: { role: input.role },
          select: {
            role: true,
            createdAt: true,
            user: { select: { id: true, name: true, username: true } },
          },
        });
      });

      return {
        member: {
          user: toMemberUser(member.user),
          role: asMemberRole(member.role),
          createdAt: member.createdAt.toISOString(),
        },
      };
    },
  );

  app.delete<{ Params: { id: string; userId: string } }>(
    "/documents/:id/members/:userId",
    async (request, reply) => {
      const user = requireUser(request);
      const id = requireResourceId(request.params.id, missingDocument);
      const memberUserId = requireResourceId(request.params.userId, missingDocument);

      const removed = await prisma.$transaction(async (tx) => {
        const access = await loadDocumentAccess(tx, id, user.id);
        if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
        const leaving = memberUserId === user.id && isGuest(access.role);
        if (!leaving && access.role !== "owner") {
          throw new AppError(403, "FORBIDDEN", cannotRemoveMember);
        }
        if (memberUserId === access.document.userId) {
          throw new AppError(400, "VALIDATION_ERROR", cannotRemoveOwner);
        }
        return tx.documentMember.deleteMany({
          where: { documentId: id, userId: memberUserId },
        });
      });

      if (removed.count === 0) throw new AppError(404, "NOT_FOUND", missingDocument);
      return reply.status(204).send();
    },
  );

  app.get<{ Params: { id: string } }>("/documents/:id/invite", async (request) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const access = await loadDocumentAccess(prisma, id, user.id);
    if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
    if (access.role !== "owner") throw new AppError(403, "FORBIDDEN", cannotManageInvite);

    const invite = await prisma.documentInvite.findUnique({
      where: { documentId: id },
      select: { role: true, createdAt: true },
    });
    return {
      invite: invite
        ? { role: asMemberRole(invite.role), createdAt: invite.createdAt.toISOString() }
        : null,
    };
  });

  app.post<{ Params: { id: string } }>("/documents/:id/invite", async (request, reply) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const input = parseBody(documentInviteSchema, request.body);
    const token = newInviteToken();
    const tokenHash = hashToken(token);

    const invite = await prisma.$transaction(async (tx) => {
      const access = await loadDocumentAccess(tx, id, user.id);
      if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
      if (access.role !== "owner") throw new AppError(403, "FORBIDDEN", cannotManageInvite);

      const existing = await tx.documentInvite.findUnique({
        where: { documentId: id },
        select: { id: true, role: true },
      });
      const role = input.role ?? (existing ? asMemberRole(existing.role) : "editor");
      if (existing) {
        return tx.documentInvite.update({
          where: { id: existing.id },
          data: { tokenHash, role },
          select: { role: true, createdAt: true },
        });
      }
      return tx.documentInvite.create({
        data: { documentId: id, tokenHash, role },
        select: { role: true, createdAt: true },
      });
    });

    return reply.status(201).send({
      invite: {
        token,
        role: asMemberRole(invite.role),
        createdAt: invite.createdAt.toISOString(),
      },
    });
  });

  app.patch<{ Params: { id: string } }>("/documents/:id/invite", async (request) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const input = parseBody(updateDocumentMemberSchema, request.body);

    const invite = await prisma.$transaction(async (tx) => {
      const access = await loadDocumentAccess(tx, id, user.id);
      if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
      if (access.role !== "owner") throw new AppError(403, "FORBIDDEN", cannotManageInvite);
      const existing = await tx.documentInvite.findUnique({
        where: { documentId: id },
        select: { id: true },
      });
      if (!existing) throw new AppError(404, "NOT_FOUND", missingInvite);
      return tx.documentInvite.update({
        where: { id: existing.id },
        data: { role: input.role },
        select: { role: true, createdAt: true },
      });
    });

    return {
      invite: {
        role: asMemberRole(invite.role),
        createdAt: invite.createdAt.toISOString(),
      },
    };
  });

  app.delete<{ Params: { id: string } }>("/documents/:id/invite", async (request, reply) => {
    const user = requireUser(request);
    const id = requireResourceId(request.params.id, missingDocument);
    const access = await loadDocumentAccess(prisma, id, user.id);
    if (!access) throw new AppError(404, "NOT_FOUND", missingDocument);
    if (access.role !== "owner") throw new AppError(403, "FORBIDDEN", cannotManageInvite);
    await prisma.documentInvite.deleteMany({ where: { documentId: id } });
    return reply.status(204).send();
  });
}
