import { createHash, randomBytes } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { User } from "@prisma/client";
import { config, sessionTtlMs, sessionTtlSeconds } from "./config.js";
import { prisma } from "./db.js";
import { AppError } from "./errors.js";

export const SESSION_COOKIE = "noter_session";

declare module "fastify" {
  interface FastifyRequest {
    user: User | null;
  }
}

export function sessionCookieBase(nodeEnv: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: nodeEnv === "production",
  };
}

function cookieBase() {
  return sessionCookieBase(config.nodeEnv);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function setSessionCookie(reply: FastifyReply, token: string) {
  reply.setCookie(SESSION_COOKIE, token, {
    ...cookieBase(),
    maxAge: sessionTtlSeconds,
  });
}

export function clearSessionCookie(reply: FastifyReply) {
  reply.clearCookie(SESSION_COOKIE, cookieBase());
}

export async function createSession(userId: string, reply: FastifyReply) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionTtlMs);
  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
  });
  setSessionCookie(reply, token);
  return token;
}

export async function destroySession(request: FastifyRequest, reply: FastifyReply) {
  const token = request.cookies[SESSION_COOKIE];
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  clearSessionCookie(reply);
}

export async function resolveSession(request: FastifyRequest, reply: FastifyReply) {
  request.user = null;
  const token = request.cookies[SESSION_COOKIE];
  if (!token) return;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });

  if (!session || session.expiresAt.getTime() <= Date.now()) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    }
    clearSessionCookie(reply);
    return;
  }

  const expiresAt = new Date(Date.now() + sessionTtlMs);
  await prisma.session.update({ where: { id: session.id }, data: { expiresAt } });
  setSessionCookie(reply, token);
  request.user = session.user;
}

export function requireUser(request: FastifyRequest): User {
  if (!request.user) {
    throw new AppError(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
  }
  return request.user;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function startSessionCleanup() {
  const run = () => {
    void prisma.session
      .deleteMany({ where: { expiresAt: { lt: new Date() } } })
      .catch((error: unknown) => {
        console.error("No se pudieron borrar las sesiones caducadas.", error);
      });
  };
  run();
  const timer = setInterval(run, DAY_MS);
  timer.unref();
  return timer;
}
