import { describe, expect, it } from "vitest";
import { authorizeDocumentSocket } from "../src/collaboration.js";
import { ORIGIN, authed, registerUser, sessionCookie, useTestApp } from "./helpers.js";

describe("colaboración en vivo", () => {
  useTestApp();

  it("autoriza al dueño y al editor, y rechaza a un tercero o un origen ajeno", async () => {
    const ana = await registerUser();
    const luis = await registerUser({
      name: "Luis",
      username: "luis",
      email: "luis@ejemplo.com",
    });
    const pepe = await registerUser({
      name: "Pepe",
      username: "pepe",
      email: "pepe@ejemplo.com",
    });
    expect(ana.status).toBe(201);

    const created = await authed(sessionCookie(ana)).post("/api/documents").send({ title: "Ideas" });
    const id = created.body.document.id as string;
    const shared = await authed(sessionCookie(ana))
      .post(`/api/documents/${id}/members`)
      .send({ username: "luis" });
    expect(shared.status).toBe(201);

    await expect(authorizeDocumentSocket(sessionCookie(ana), ORIGIN, id)).resolves.toMatchObject({
      name: "Ana",
    });
    await expect(authorizeDocumentSocket(sessionCookie(luis), ORIGIN, id)).resolves.toMatchObject({
      name: "Luis",
    });
    await expect(authorizeDocumentSocket(sessionCookie(pepe), ORIGIN, id)).resolves.toBeNull();
    await expect(
      authorizeDocumentSocket(sessionCookie(ana), "http://evil.example", id),
    ).resolves.toBeNull();
    await expect(
      authorizeDocumentSocket(sessionCookie(ana), "http://192.168.1.109:5173", id),
    ).resolves.toMatchObject({ name: "Ana" });
    await expect(authorizeDocumentSocket(null, ORIGIN, id)).resolves.toBeNull();
  });
});
