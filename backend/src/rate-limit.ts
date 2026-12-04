import type { FastifyReply, FastifyRequest } from "fastify";
import { AppError } from "./errors.js";

const WINDOW_MS = 60_000;

const buckets = new Map<string, number[]>();

const routeLimits: Record<string, number> = {
  "POST /api/waitlist": 5,
  "POST /api/auth/login": 10,
  "POST /api/auth/register": 10,
};

export function resetRateLimits() {
  buckets.clear();
}

export function enforceRateLimit(request: FastifyRequest, reply: FastifyReply) {
  if (request.method === "OPTIONS") return;

  const path = request.url.split("?")[0] ?? request.url;
  const rule = `${request.method} ${path}`;
  const specific = routeLimits[rule];
  const limit = specific ?? 300;
  const key = specific ? `${request.ip}:${rule}` : `${request.ip}:general`;
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((timestamp) => now - timestamp < WINDOW_MS);

  if (recent.length >= limit) {
    const retryAfter = Math.max(1, Math.ceil((recent[0]! + WINDOW_MS - now) / 1000));
    reply.header("Retry-After", String(retryAfter));
    throw new AppError(
      429,
      "RATE_LIMITED",
      "Demasiados intentos. Prueba de nuevo en un minuto.",
    );
  }

  recent.push(now);
  buckets.set(key, recent);
}
