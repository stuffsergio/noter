import mysql from "mysql2/promise";
import supertest from "supertest";
import { beforeAll, afterAll, beforeEach } from "vitest";
import { buildApp } from "../src/app.js";
import { resetRateLimits } from "../src/rate-limit.js";
import { clearWaitlistCache } from "../src/routes/waitlist.js";

export const ORIGIN = "http://localhost:5173";

type TestApp = Awaited<ReturnType<typeof buildApp>>;
type Agent = ReturnType<typeof supertest>;

let app: TestApp;
export let request: Agent;

export async function resetDb() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url.includes("noter_test")) {
    throw new Error(`Rechazado: DATABASE_URL no apunta a noter_test (${url}).`);
  }
  const connection = await mysql.createConnection(url);
  try {
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of [
      "document_invites",
      "document_members",
      "documents",
      "folders",
      "sessions",
      "waitlist_entries",
      "users",
    ]) {
      await connection.query(`TRUNCATE TABLE \`${table}\``);
    }
    await connection.query("SET FOREIGN_KEY_CHECKS = 1");
  } finally {
    await connection.end();
  }
  resetRateLimits();
  clearWaitlistCache();
}

export function useTestApp() {
  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    request = supertest(app.server);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await resetDb();
  });
}

export function sessionCookie(response: supertest.Response) {
  const header = response.headers["set-cookie"];
  const values = Array.isArray(header) ? header : header ? [header] : [];
  const session = values.find((value) => value.startsWith("noter_session="));
  if (!session) throw new Error("Falta la cookie de sesión.");
  return session.split(";")[0] ?? session;
}

export async function registerUser(
  overrides: Partial<{ name: string; username: string; email: string; password: string }> = {},
) {
  const response = await request
    .post("/api/auth/register")
    .set("Origin", ORIGIN)
    .send({
      name: "Ana",
      username: "ana_dev",
      email: "ana@ejemplo.com",
      password: "password1",
      ...overrides,
    });
  return response;
}

export function authed(cookie: string) {
  return {
    get: (path: string) => request.get(path).set("Cookie", cookie),
    post: (path: string) => request.post(path).set("Origin", ORIGIN).set("Cookie", cookie),
    patch: (path: string) => request.patch(path).set("Origin", ORIGIN).set("Cookie", cookie),
    delete: (path: string) => request.delete(path).set("Origin", ORIGIN).set("Cookie", cookie),
  };
}
