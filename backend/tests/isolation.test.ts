import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { authed, registerUser, sessionCookie, useTestApp } from "./helpers.js";

describe("aislamiento entre usuarios", () => {
  useTestApp();

  it("no permite leer, modificar ni borrar carpetas o documentos de otra persona", async () => {
    const ana = authed(sessionCookie(await registerUser()));
    const luis = authed(
      sessionCookie(await registerUser({ username: "luis", email: "luis@ejemplo.com", name: "Luis" })),
    );

    const folder = await ana.post("/api/folders").send({ name: "Privado" });
    const document = await ana.post("/api/documents").send({
      title: "Secreto",
      folderId: folder.body.folder.id,
    });
    const folderId = folder.body.folder.id as string;
    const documentId = document.body.document.id as string;

    expect((await luis.get(`/api/documents/${documentId}`)).status).toBe(404);
    expect((await luis.patch(`/api/documents/${documentId}`).send({ title: "Robado" })).status).toBe(404);
    expect((await luis.delete(`/api/documents/${documentId}`)).status).toBe(404);
    expect((await luis.patch(`/api/folders/${folderId}`).send({ name: "Ajeno" })).status).toBe(404);
    expect((await luis.delete(`/api/folders/${folderId}`)).status).toBe(404);
    expect((await luis.post("/api/folders").send({ name: "Dentro", parentId: folderId })).status).toBe(404);
    expect((await luis.post("/api/documents").send({ title: "Dentro", folderId })).status).toBe(404);

    const ownFolder = await luis.post("/api/folders").send({ name: "Mía" });
    const moved = await luis
      .patch(`/api/folders/${ownFolder.body.folder.id}`)
      .send({ parentId: folderId });
    expect(moved.status).toBe(404);

    const tree = await luis.get("/api/tree");
    const ids = [
      ...tree.body.folders.map((item: { id: string }) => item.id),
      ...tree.body.documents.map((item: { id: string }) => item.id),
    ];
    expect(ids).not.toContain(folderId);
    expect(ids).not.toContain(documentId);

    expect((await ana.get(`/api/documents/${documentId}`)).status).toBe(200);
    expect((await ana.get(`/api/documents/${randomUUID()}`)).body.error.code).toBe("NOT_FOUND");
  });
});
