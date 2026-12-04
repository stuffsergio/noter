import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../src/db.js";
import { sessionCookieBase } from "../src/session.js";
import { ORIGIN, registerUser, request, sessionCookie, useTestApp } from "./helpers.js";

describe("autenticación", () => {
  useTestApp();

  it("marca la cookie como segura solo en producción", () => {
    expect(sessionCookieBase("production").secure).toBe(true);
    expect(sessionCookieBase("development").secure).toBe(false);
    expect(sessionCookieBase("test").httpOnly).toBe(true);
    expect(sessionCookieBase("test").sameSite).toBe("lax");
    expect(sessionCookieBase("test").path).toBe("/");
  });

  it("registra al usuario, guarda la contraseña con argon2id y abre sesión", async () => {
    const response = await registerUser({ username: "Ana_Dev", email: "  Ana@Ejemplo.com " });
    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "Ana",
      username: "ana_dev",
      email: "ana@ejemplo.com",
    });
    expect(response.body.user.password).toBeUndefined();
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.user.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    const header = String(response.headers["set-cookie"]);
    expect(header).toContain("noter_session=");
    expect(header.toLowerCase()).toContain("httponly");
    expect(header.toLowerCase()).toContain("samesite=lax");
    expect(header.toLowerCase()).toContain("path=/");
    expect(header.toLowerCase()).not.toContain("secure");

    const stored = await prisma.user.findUnique({ where: { email: "ana@ejemplo.com" } });
    expect(stored?.passwordHash.startsWith("$argon2id$")).toBe(true);
    expect(stored?.passwordHash).not.toBe("password1");

    const token = sessionCookie(response).split("=")[1] ?? "";
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await prisma.session.findUnique({ where: { tokenHash } });
    expect(session?.userId).toBe(stored?.id);
    expect(await prisma.session.findFirst({ where: { tokenHash: token } })).toBeNull();
  });

  it("devuelve los campos inválidos del registro", async () => {
    const response = await request.post("/api/auth/register").set("Origin", ORIGIN).send({});
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.fields).toMatchObject({
      name: expect.any(String),
      username: expect.any(String),
      email: expect.any(String),
      password: expect.any(String),
    });
  });

  it("rechaza un email o un nombre de usuario que ya existen", async () => {
    await registerUser();
    const email = await registerUser({ username: "otra_persona", email: "ana@ejemplo.com" });
    expect(email.status).toBe(409);
    expect(email.body.error.code).toBe("EMAIL_TAKEN");

    const username = await registerUser({ username: "ana_dev", email: "otra@ejemplo.com" });
    expect(username.status).toBe(409);
    expect(username.body.error.code).toBe("USERNAME_TAKEN");
  });

  it("inicia sesión y responde igual si el email no existe o la contraseña no coincide", async () => {
    await registerUser();
    const ok = await request
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: "ANA@ejemplo.com", password: "password1" });
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe("ana@ejemplo.com");
    expect(sessionCookie(ok)).toContain("noter_session=");

    const unknown = await request
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: "nadie@ejemplo.com", password: "password1" });
    const wrong = await request
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: "ana@ejemplo.com", password: "incorrecta" });
    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
    expect(unknown.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("limita los inicios de sesión", async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request
        .post("/api/auth/login")
        .set("Origin", ORIGIN)
        .send({ email: "nadie@ejemplo.com", password: "password1" });
      expect(response.status).toBe(401);
    }
    const limited = await request
      .post("/api/auth/login")
      .set("Origin", ORIGIN)
      .send({ email: "nadie@ejemplo.com", password: "password1" });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMITED");
    expect(limited.headers["retry-after"]).toBeDefined();
  });

  it("cierra la sesión aunque no hubiera ninguna", async () => {
    const registered = await registerUser();
    const cookie = sessionCookie(registered);
    const me = await request.get("/api/auth/me").set("Cookie", cookie);
    expect(me.status).toBe(200);
    expect(me.body.user.username).toBe("ana_dev");

    const logout = await request.post("/api/auth/logout").set("Origin", ORIGIN).set("Cookie", cookie);
    expect(logout.status).toBe(204);
    expect(logout.text).toBe("");

    const again = await request.get("/api/auth/me").set("Cookie", cookie);
    expect(again.status).toBe(401);
    expect(again.body.error.code).toBe("UNAUTHENTICATED");

    const anonymous = await request.post("/api/auth/logout").set("Origin", ORIGIN);
    expect(anonymous.status).toBe(204);
  });

  it("exige sesión para consultar el usuario actual", async () => {
    const response = await request.get("/api/auth/me");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("renueva la caducidad y borra la sesión cuando ya expiró", async () => {
    const registered = await registerUser();
    const cookie = sessionCookie(registered);
    const token = cookie.split("=")[1] ?? "";
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await prisma.session.findUniqueOrThrow({ where: { tokenHash } });

    await prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: new Date(Date.now() + 5_000) },
    });
    const renewed = await request.get("/api/auth/me").set("Cookie", cookie);
    expect(renewed.status).toBe(200);
    const after = await prisma.session.findUniqueOrThrow({ where: { id: session.id } });
    expect(after.expiresAt.getTime()).toBeGreaterThan(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    const expired = await request.get("/api/auth/me").set("Cookie", cookie);
    expect(expired.status).toBe(401);
    expect(await prisma.session.findUnique({ where: { id: session.id } })).toBeNull();
  });
});
