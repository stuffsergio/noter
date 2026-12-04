import { describe, expect, it } from "vitest";
import { prisma } from "../src/db.js";
import { clearWaitlistCache } from "../src/routes/waitlist.js";
import { ORIGIN, registerUser, request, sessionCookie, useTestApp } from "./helpers.js";

describe("seguridad de la API", () => {
  useTestApp();

  it("rechaza cambios cuyo Origin no es el del frontend", async () => {
    const cookie = sessionCookie(await registerUser());
    const missing = await request.post("/api/auth/logout");
    expect(missing.status).toBe(403);
    expect(missing.body.error.code).toBe("FORBIDDEN_ORIGIN");

    const foreign = await request
      .post("/api/folders")
      .set("Origin", "https://malicioso.example")
      .set("Cookie", cookie)
      .send({ name: "No" });
    expect(foreign.status).toBe(403);
    expect(foreign.body.error.code).toBe("FORBIDDEN_ORIGIN");

    const read = await request.get("/api/auth/me").set("Cookie", cookie);
    expect(read.status).toBe(200);
  });

  it("exige sesión para el árbol", async () => {
    const response = await request.get("/api/tree");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("limita el tamaño del cuerpo en el resto de rutas", async () => {
    const response = await request
      .post("/api/waitlist")
      .set("Origin", ORIGIN)
      .send({ email: `${"a".repeat(20_000)}@ejemplo.com` });
    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    expect(response.body.error.stack).toBeUndefined();
  });

  it("no devuelve la traza cuando falla algo inesperado", async () => {
    clearWaitlistCache();
    await prisma.$executeRawUnsafe("RENAME TABLE `waitlist_entries` TO `waitlist_entries_hidden`");
    try {
      const response = await request.get("/api/waitlist/count");
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: {
          code: "INTERNAL_ERROR",
          message: "Algo ha fallado. Inténtalo de nuevo.",
        },
      });
    } finally {
      await prisma.$executeRawUnsafe("RENAME TABLE `waitlist_entries_hidden` TO `waitlist_entries`");
    }
  });
});
