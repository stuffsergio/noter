import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { AppError, isUniqueViolation } from "../errors.js";
import { parseWaitlistEmail } from "../schemas.js";

const CACHE_MS = 60_000;

let cache: { count: number; expiresAt: number } | null = null;

export function clearWaitlistCache() {
  cache = null;
}

async function waitlistCount() {
  const now = Date.now();
  if (cache && cache.expiresAt > now) return cache.count;
  const count = await prisma.waitlistEntry.count();
  cache = { count, expiresAt: now + CACHE_MS };
  return count;
}

export async function waitlistRoutes(app: FastifyInstance) {
  app.post("/waitlist", async (request, reply) => {
    const email = parseWaitlistEmail(request.body);
    const existing = await prisma.waitlistEntry.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw new AppError(409, "ALREADY_REGISTERED", "Este email ya está en la lista.");
    }

    try {
      await prisma.waitlistEntry.create({ data: { email } });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AppError(409, "ALREADY_REGISTERED", "Este email ya está en la lista.");
      }
      throw error;
    }

    clearWaitlistCache();
    return reply.status(201).send({ message: "Te has unido a la lista de espera" });
  });

  app.get("/waitlist/count", async () => ({ count: await waitlistCount() }));
}
