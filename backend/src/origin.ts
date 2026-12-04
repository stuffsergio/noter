import type { FastifyRequest } from "fastify";
import { config } from "./config.js";
import { AppError } from "./errors.js";

const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export function assertAllowedOrigin(request: FastifyRequest) {
  if (!MUTATING.has(request.method)) return;
  const header = request.headers.origin;
  if (typeof header !== "string" || !sameOrigin(header, config.frontendOrigin)) {
    throw new AppError(403, "FORBIDDEN_ORIGIN", "El origen de la petición no está permitido.");
  }
}

function sameOrigin(left: string, right: string) {
  try {
    return new URL(left).origin === new URL(right).origin;
  } catch {
    return false;
  }
}
