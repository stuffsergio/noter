import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { AppError, isUniqueViolation, uniqueFields } from "../errors.js";
import { dummyPasswordHash, hashPassword, verifyPassword } from "../password.js";
import { loginSchema, parseBody, registerSchema } from "../schemas.js";
import { toUser } from "../serialize.js";
import { createSession, destroySession, requireUser } from "../session.js";

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/register", async (request, reply) => {
    const input = parseBody(registerSchema, request.body);
    const clash = await prisma.user.findFirst({
      where: { OR: [{ email: input.email }, { username: input.username }] },
      select: { email: true, username: true },
    });
    if (clash?.email === input.email) {
      throw new AppError(409, "EMAIL_TAKEN", "Ese email ya tiene una cuenta.");
    }
    if (clash?.username === input.username) {
      throw new AppError(409, "USERNAME_TAKEN", "Ese nombre de usuario ya está en uso.");
    }

    try {
      const user = await prisma.user.create({
        data: {
          name: input.name,
          username: input.username,
          email: input.email,
          passwordHash: await hashPassword(input.password),
        },
      });
      await createSession(user.id, reply);
      return reply.status(201).send({ user: toUser(user) });
    } catch (error) {
      if (isUniqueViolation(error)) {
        const fields = uniqueFields(error);
        if (fields.includes("email")) {
          throw new AppError(409, "EMAIL_TAKEN", "Ese email ya tiene una cuenta.");
        }
        throw new AppError(409, "USERNAME_TAKEN", "Ese nombre de usuario ya está en uso.");
      }
      throw error;
    }
  });

  app.post("/auth/login", async (request, reply) => {
    const input = parseBody(loginSchema, request.body);
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    const hash = user?.passwordHash ?? (await dummyPasswordHash());
    const matches = await verifyPassword(hash, input.password).catch(() => false);
    if (!user || !matches) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Email o contraseña incorrectos.");
    }
    await createSession(user.id, reply);
    return { user: toUser(user) };
  });

  app.post("/auth/logout", async (request, reply) => {
    await destroySession(request, reply);
    return reply.status(204).send();
  });

  app.get("/auth/me", async (request) => {
    const user = requireUser(request);
    return { user: toUser(user) };
  });
}
