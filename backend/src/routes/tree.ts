import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { requireUser } from "../session.js";
import { toAccessibleDocument, toFolder } from "../serialize.js";

export async function treeRoutes(app: FastifyInstance) {
  app.get("/tree", async (request) => {
    const user = requireUser(request);
    const [folders, owned, memberships] = await Promise.all([
      prisma.folder.findMany({
        where: { userId: user.id },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      }),
      prisma.document.findMany({
        where: { userId: user.id },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          folderId: true,
          position: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { members: true } },
        },
      }),
      prisma.documentMember.findMany({
        where: { userId: user.id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          role: true,
          document: {
            select: {
              id: true,
              title: true,
              folderId: true,
              position: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      }),
    ]);

    const ownedIds = new Set(owned.map((document) => document.id));

    return {
      folders: folders.map(toFolder),
      documents: [
        ...owned.map((document) =>
          toAccessibleDocument(document, {
            role: "owner",
            shared: document._count.members > 0,
          }),
        ),
        ...memberships
          .filter((membership) => !ownedIds.has(membership.document.id))
          .map((membership) =>
            toAccessibleDocument(membership.document, {
              role: membership.role === "viewer" ? "viewer" : "editor",
              shared: true,
            }),
          ),
      ],
    };
  });
}
