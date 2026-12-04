import { describe, expect, it } from "vitest";
import { prisma } from "../src/db.js";
import { ORIGIN, request, useTestApp } from "./helpers.js";

describe("lista de espera", () => {
  useTestApp();

  it("apunta un email y devuelve el total", async () => {
    const before = await request.get("/api/waitlist/count");
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ count: 0 });

    const created = await request
      .post("/api/waitlist")
      .set("Origin", ORIGIN)
      .send({ email: "  Ana@Ejemplo.com " });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ message: "Te has unido a la lista de espera" });

    const stored = await prisma.waitlistEntry.findUnique({ where: { email: "ana@ejemplo.com" } });
    expect(stored).not.toBeNull();

    const after = await request.get("/api/waitlist/count");
    expect(after.body).toEqual({ count: 1 });
  });

  it("rechaza un email inválido", async () => {
    const response = await request
      .post("/api/waitlist")
      .set("Origin", ORIGIN)
      .send({ email: "no-es-un-email" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_EMAIL");
  });

  it("rechaza un email que ya está en la lista, sin distinguir mayúsculas", async () => {
    await request.post("/api/waitlist").set("Origin", ORIGIN).send({ email: "ana@ejemplo.com" });
    const response = await request
      .post("/api/waitlist")
      .set("Origin", ORIGIN)
      .send({ email: "ANA@ejemplo.com" });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("ALREADY_REGISTERED");
    expect(await prisma.waitlistEntry.count()).toBe(1);
  });

  it("limita las peticiones y avisa cuándo reintentar", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request
        .post("/api/waitlist")
        .set("Origin", ORIGIN)
        .send({ email: "no-es-un-email" });
      expect(response.status).toBe(400);
    }
    const limited = await request
      .post("/api/waitlist")
      .set("Origin", ORIGIN)
      .send({ email: "ana@ejemplo.com" });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMITED");
    expect(Number(limited.headers["retry-after"])).toBeGreaterThan(0);
  });
});
