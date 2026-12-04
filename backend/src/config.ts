import "dotenv/config";

function frontendOrigin() {
  const raw = process.env.FRONTEND_URL ?? "http://localhost:5173";
  try {
    return new URL(raw).origin;
  } catch {
    throw new Error(`FRONTEND_URL no es una URL válida: ${raw}`);
  }
}

function databaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la variable de entorno DATABASE_URL.");
  return url;
}

const parsedTtl = Number(process.env.SESSION_TTL_DAYS ?? 30);
const sessionTtlDays = Number.isFinite(parsedTtl) && parsedTtl > 0 ? parsedTtl : 30;

export const config = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: databaseUrl(),
  frontendOrigin: frontendOrigin(),
  sessionTtlDays,
};

export const sessionTtlMs = config.sessionTtlDays * 24 * 60 * 60 * 1000;
export const sessionTtlSeconds = config.sessionTtlDays * 24 * 60 * 60;
