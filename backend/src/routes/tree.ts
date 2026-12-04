import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { requireUser } from "../session.js";
import { toDocument, toFolder } from "../serialize.js";

export async function treeRoutes(app: FastifyInstance) {
  app.get("/tree", async (request) => {
    const user = requireUser(request);
    const [folders, documents] = await Promise.all([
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
        },
      }),
    ]);

    return {
      folders: folders.map(toFolder),
      documents: documents.map((document) => toDocument(document)),
    };
  });
}
