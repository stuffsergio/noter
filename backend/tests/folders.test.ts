import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { authed, registerUser, sessionCookie, useTestApp } from "./helpers.js";

describe("carpetas", () => {
  useTestApp();

  async function owner() {
    return authed(sessionCookie(await registerUser()));
  }

  it("crea carpetas en orden y las devuelve en el árbol sin el contenido de los documentos", async () => {
    const api = await owner();
    const root = await api.post("/api/folders").send({ name: "  Trabajo  ", parentId: null });
    expect(root.status).toBe(201);
    expect(root.body.folder).toMatchObject({ name: "Trabajo", parentId: null, position: 0 });

    const sibling = await api.post("/api/folders").send({ name: "Personal" });
    expect(sibling.body.folder.position).toBe(1);

    const child = await api
      .post("/api/folders")
      .send({ name: "Proyectos", parentId: root.body.folder.id });
    expect(child.body.folder).toMatchObject({ parentId: root.body.folder.id, position: 0 });

    const document = await api
      .post("/api/documents")
      .send({ title: "Ideas", folderId: root.body.folder.id });
    const tree = await api.get("/api/tree");
    expect(tree.status).toBe(200);
    expect(tree.body.folders).toHaveLength(3);
    expect(tree.body.documents).toEqual([
      expect.objectContaining({ id: document.body.document.id, title: "Ideas" }),
    ]);
    expect(tree.body.documents[0].content).toBeUndefined();
    expect(tree.body.documents[0].userId).toBeUndefined();
    expect(tree.body.folders[0].userId).toBeUndefined();
  });

  it("valida el nombre y responde 404 si la carpeta padre no existe", async () => {
    const api = await owner();
    const invalid = await api.post("/api/folders").send({ name: "   " });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    expect(invalid.body.error.fields.name).toEqual(expect.any(String));

    const missing = await api.post("/api/folders").send({ name: "Nueva", parentId: randomUUID() });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("NOT_FOUND");
  });

  it("reordena las hermanas y rechaza mover una carpeta dentro de sí misma", async () => {
    const api = await owner();
    const first = await api.post("/api/folders").send({ name: "A" });
    const second = await api.post("/api/folders").send({ name: "B" });
    const third = await api.post("/api/folders").send({ name: "C" });
    const child = await api
      .post("/api/folders")
      .send({ name: "A1", parentId: first.body.folder.id });

    const moved = await api
      .patch(`/api/folders/${first.body.folder.id}`)
      .send({ position: 2 });
    expect(moved.status).toBe(200);
    expect(moved.body.folder.position).toBe(2);

    const tree = await api.get("/api/tree");
    const root = tree.body.folders
      .filter((folder: { parentId: string | null }) => folder.parentId === null)
      .sort((a: { position: number }, b: { position: number }) => a.position - b.position);
    expect(root.map((folder: { name: string; position: number }) => [folder.name, folder.position])).toEqual([
      ["B", 0],
      ["C", 1],
      ["A", 2],
    ]);

    const intoSelf = await api
      .patch(`/api/folders/${first.body.folder.id}`)
      .send({ parentId: first.body.folder.id });
    expect(intoSelf.status).toBe(400);
    expect(intoSelf.body.error.code).toBe("INVALID_MOVE");

    const intoChild = await api
      .patch(`/api/folders/${first.body.folder.id}`)
      .send({ parentId: child.body.folder.id });
    expect(intoChild.status).toBe(400);
    expect(intoChild.body.error.code).toBe("INVALID_MOVE");

    const renamed = await api
      .patch(`/api/folders/${second.body.folder.id}`)
      .send({ name: "Notas" });
    expect(renamed.body.folder.name).toBe("Notas");

    const missing = await api.patch(`/api/folders/${randomUUID()}`).send({ name: "Nada" });
    expect(missing.status).toBe(404);
    expect(third.body.folder.name).toBe("C");
  });

  it("borra la carpeta con sus subcarpetas y documentos", async () => {
    const api = await owner();
    const parent = await api.post("/api/folders").send({ name: "Trabajo" });
    const child = await api
      .post("/api/folders")
      .send({ name: "Proyectos", parentId: parent.body.folder.id });
    const inside = await api
      .post("/api/documents")
      .send({ title: "Dentro", folderId: child.body.folder.id });
    const outside = await api.post("/api/folders").send({ name: "Personal" });
    const kept = await api
      .post("/api/documents")
      .send({ title: "Fuera", folderId: outside.body.folder.id });

    const removed = await api.delete(`/api/folders/${parent.body.folder.id}`);
    expect(removed.status).toBe(204);
    expect((await api.get(`/api/documents/${inside.body.document.id}`)).status).toBe(404);
    expect((await api.patch(`/api/folders/${child.body.folder.id}`).send({ name: "X" })).status).toBe(404);
    expect((await api.get(`/api/documents/${kept.body.document.id}`)).status).toBe(200);

    const missing = await api.delete(`/api/folders/${randomUUID()}`);
    expect(missing.status).toBe(404);
    const garbage = await api.delete("/api/folders/no-es-un-uuid");
    expect(garbage.status).toBe(404);
  });
});
