import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { AppError, isUniqueViolation } from "../errors.js";
import {
  normalizeUsernameQuery,
  parseBody,
  readConfirmation,
  updateUserSchema,
} from "../schemas.js";
import { toUser } from "../serialize.js";
import { clearSessionCookie, requireUser } from "../session.js";

export async function userRoutes(app: FastifyInstance) {
  app.patch("/users/me", async (request) => {
    const current = requireUser(request);
    const input = parseBody(updateUserSchema, request.body);

    try {
      const user = await prisma.$transaction(async (tx) => {
        if (input.username !== undefined && input.username !== current.username) {
          const taken = await tx.user.findUnique({
            where: { username: input.username },
            select: { id: true },
          });
          if (taken) {
            throw new AppError(409, "USERNAME_TAKEN", "Ese nombre de usuario ya está en uso.");
          }
        }
        return tx.user.update({
          where: { id: current.id },
          data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.username !== undefined ? { username: input.username } : {}),
          },
        });
      });
      return { user: toUser(user) };
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AppError(409, "USERNAME_TAKEN", "Ese nombre de usuario ya está en uso.");
      }
      throw error;
    }
  });

  app.get("/users/username-available", async (request) => {
    const current = requireUser(request);
    const query = request.query as { username?: unknown };
    const username = normalizeUsernameQuery(query.username);
    if (!username) return { available: false };
    if (username === current.username) return { available: true };
    const taken = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    return { available: !taken };
  });

  app.delete("/users/me", async (request, reply) => {
    const current = requireUser(request);
    const confirmation = readConfirmation(request.body);
    if (confirmation !== `Eliminar ${current.username}`) {
      throw new AppError(400, "INVALID_CONFIRMATION", "La confirmación no coincide.");
    }
    await prisma.user.delete({ where: { id: current.id } });
    clearSessionCookie(reply);
    return reply.status(204).send();
  });
}
