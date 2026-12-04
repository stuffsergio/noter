import type { FastifyRequest } from "fastify";
import { config } from "./config.js";
import { AppError } from "./errors.js";

const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export function isAllowedFrontendOrigin(origin: string) {
  try {
    const incoming = new URL(origin);
    const allowed = new URL(config.frontendOrigin);
    if (incoming.origin === allowed.origin) return true;
    if (config.nodeEnv !== "development") return false;
    return (
      incoming.protocol === allowed.protocol &&
      incoming.port === allowed.port &&
      isPrivateDevHost(incoming.hostname)
    );
  } catch {
    return false;
  }
}

export function assertAllowedOrigin(request: FastifyRequest) {
  if (!MUTATING.has(request.method)) return;
  const header = request.headers.origin;
  if (typeof header !== "string" || !isAllowedFrontendOrigin(header)) {
    throw new AppError(403, "FORBIDDEN_ORIGIN", "El origen de la petición no está permitido.");
  }
}

function isPrivateDevHost(hostname: string) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)
  );
}
