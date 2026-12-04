import { describe, expect, it } from "vitest";
import { prisma } from "../src/db.js";
import { authed, ORIGIN, registerUser, request, sessionCookie, useTestApp } from "./helpers.js";

describe("usuario", () => {
  useTestApp();

  it("actualiza el nombre y el nombre de usuario", async () => {
    const cookie = sessionCookie(await registerUser());
    const response = await authed(cookie).patch("/api/users/me").send({
      name: "  Ana López ",
      username: "Ana",
    });
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ name: "Ana López", username: "ana" });
  });

  it("valida el perfil y no deja repetir un nombre de usuario", async () => {
    const ana = sessionCookie(await registerUser());
    await registerUser({ username: "luis", email: "luis@ejemplo.com" });

    const invalid = await authed(ana).patch("/api/users/me").send({ username: "!" });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    expect(invalid.body.error.fields.username).toEqual(expect.any(String));

    const empty = await authed(ana).patch("/api/users/me").send({});
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe("VALIDATION_ERROR");

    const taken = await authed(ana).patch("/api/users/me").send({ username: "LUIS" });
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe("USERNAME_TAKEN");
  });

  it("dice si un nombre de usuario está libre", async () => {
    const cookie = sessionCookie(await registerUser());
    await registerUser({ username: "luis", email: "luis@ejemplo.com" });
    const api = authed(cookie);

    expect((await api.get("/api/users/username-available?username=libre")).body).toEqual({
      available: true,
    });
    expect((await api.get("/api/users/username-available?username=LUIS")).body).toEqual({
      available: false,
    });
    expect((await api.get("/api/users/username-available?username=Ana_Dev")).body).toEqual({
      available: true,
    });
    expect((await api.get("/api/users/username-available?username=no")).body).toEqual({
      available: false,
    });

    const anonymous = await request.get("/api/users/username-available?username=libre");
    expect(anonymous.status).toBe(401);
  });

  it("exige la frase exacta y borra en cascada sesiones, carpetas y documentos", async () => {
    const registered = await registerUser();
    const cookie = sessionCookie(registered);
    const userId = registered.body.user.id as string;
    const api = authed(cookie);

    const folder = await api.post("/api/folders").send({ name: "Trabajo", parentId: null });
    const child = await api
      .post("/api/folders")
      .send({ name: "Proyectos", parentId: folder.body.folder.id });
    await api.post("/api/documents").send({ title: "Ideas", folderId: child.body.folder.id });

    const wrong = await api.delete("/api/users/me").send({ confirmation: "eliminar ana_dev" });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe("INVALID_CONFIRMATION");
    expect((await api.get("/api/auth/me")).status).toBe(200);

    const spaced = await api.delete("/api/users/me").send({ confirmation: "Eliminar ana_dev " });
    expect(spaced.status).toBe(400);

    const removed = await api.delete("/api/users/me").send({ confirmation: "Eliminar ana_dev" });
    expect(removed.status).toBe(204);
    expect(String(removed.headers["set-cookie"]).toLowerCase()).toContain("noter_session=");

    expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
    expect(await prisma.session.count({ where: { userId } })).toBe(0);
    expect(await prisma.folder.count({ where: { userId } })).toBe(0);
    expect(await prisma.document.count({ where: { userId } })).toBe(0);

    const me = await request.get("/api/auth/me").set("Cookie", cookie).set("Origin", ORIGIN);
    expect(me.status).toBe(401);
  });
});
