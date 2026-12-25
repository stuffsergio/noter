import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { config } from "./config.js";
import { AppError } from "./errors.js";
import { assertAllowedOrigin, isAllowedFrontendOrigin } from "./origin.js";
import { enforceRateLimit } from "./rate-limit.js";
import { authRoutes } from "./routes/auth.js";
import { documentRoutes } from "./routes/documents.js";
import { folderRoutes } from "./routes/folders.js";
import { healthRoutes } from "./routes/health.js";
import { exportRoutes } from "./routes/export.js";
import { searchRoutes } from "./routes/search.js";
import { treeRoutes } from "./routes/tree.js";
import { userRoutes } from "./routes/users.js";
import { waitlistRoutes } from "./routes/waitlist.js";
import { resolveSession } from "./session.js";

const BODY_LIMIT = 16 * 1024;

export async function buildApp() {
  const app = Fastify({
    logger: config.nodeEnv === "test" ? false : true,
    bodyLimit: BODY_LIMIT,
    trustProxy: true,
  });

  await app.register(cookie);
  await app.register(cors, {
    origin: (origin, callback) => {
      if (!origin || isAllowedFrontendOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    exposedHeaders: ["Retry-After"],
  });

  app.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof AppError) {
      const payload: { code: string; message: string; fields?: Record<string, string> } = {
        code: error.code,
        message: error.message,
      };
      if (error.fields && Object.keys(error.fields).length > 0) payload.fields = error.fields;
      return reply.status(error.statusCode).send({ error: payload });
    }

    const statusCode =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof error.statusCode === "number"
        ? error.statusCode
        : 500;
    if (statusCode === 413) {
      return reply.status(413).send({
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "El contenido es demasiado grande.",
        },
      });
    }

    if (statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({
        error: {
          code: statusCode === 404 ? "NOT_FOUND" : "VALIDATION_ERROR",
          message: statusCode === 404 ? "No se ha encontrado." : "La petición no es válida.",
        },
      });
    }

    request.log.error({ err: error }, "Error inesperado");
    return reply.status(500).send({
      error: {
        code: "INTERNAL_ERROR",
        message: "Algo ha fallado. Inténtalo de nuevo.",
      },
    });
  });

  app.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({
      error: { code: "NOT_FOUND", message: "No se ha encontrado." },
    });
  });

  app.addHook("onRequest", async (request, reply) => {
    enforceRateLimit(request as FastifyRequest, reply as FastifyReply);
  });

  app.addHook("preHandler", async (request, reply) => {
    const current = request as FastifyRequest;
    const response = reply as FastifyReply;
    current.user = null;
    assertAllowedOrigin(current);
    await resolveSession(current, response);
  });

  await app.register(
    async (api) => {
      await api.register(healthRoutes);
      await api.register(waitlistRoutes);
      await api.register(authRoutes);
      await api.register(userRoutes);
      await api.register(treeRoutes);
      await api.register(folderRoutes);
      await api.register(documentRoutes);
      await api.register(exportRoutes);
      await api.register(searchRoutes);
    },
    { prefix: "/api" },
  );

  return app;
}
