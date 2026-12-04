import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { authed, registerUser, sessionCookie, useTestApp } from "./helpers.js";

const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

describe("documentos", () => {
  useTestApp();

  async function owner() {
    return authed(sessionCookie(await registerUser()));
  }

  it("crea un documento con el contenido inicial y lo lee", async () => {
    const api = await owner();
    const folder = await api.post("/api/folders").send({ name: "Trabajo" });
    const created = await api.post("/api/documents").send({ folderId: folder.body.folder.id });
    expect(created.status).toBe(201);
    expect(created.body.document).toMatchObject({
      title: "Sin título",
      folderId: folder.body.folder.id,
      position: 0,
      content: EMPTY_DOC,
    });

    const second = await api
      .post("/api/documents")
      .send({ title: "  Ideas  ", folderId: folder.body.folder.id });
    expect(second.body.document).toMatchObject({ title: "Ideas", position: 1 });

    const fetched = await api.get(`/api/documents/${created.body.document.id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.document.content).toEqual(EMPTY_DOC);

    const missingFolder = await api.post("/api/documents").send({ folderId: randomUUID() });
    expect(missingFolder.status).toBe(404);

    const invalid = await api.post("/api/documents").send({ title: " " });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("guarda el contenido, no lo reenvía y se queda con la última escritura", async () => {
    const api = await owner();
    const created = await api.post("/api/documents").send({ title: "Ideas" });
    const id = created.body.document.id as string;
    const first = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "uno" }] }] };
    const second = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "dos" }] }] };

    const saved = await api.patch(`/api/documents/${id}`).send({ content: first, title: "Notas" });
    expect(saved.status).toBe(200);
    expect(saved.body.document).toEqual({
      id,
      updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
    expect(saved.body.document.content).toBeUndefined();

    await api.patch(`/api/documents/${id}`).send({ content: second });
    const fetched = await api.get(`/api/documents/${id}`);
    expect(fetched.body.document.title).toBe("Notas");
    expect(fetched.body.document.content).toEqual(second);

    const invalid = await api.patch(`/api/documents/${id}`).send({ content: { type: "paragraph" } });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    expect(invalid.body.error.message).toBe("El contenido no es válido.");

    const empty = await api.patch(`/api/documents/${id}`).send({});
    expect(empty.status).toBe(400);

    const missing = await api.patch(`/api/documents/${randomUUID()}`).send({ title: "Nada" });
    expect(missing.status).toBe(404);
    const garbage = await api.get("/api/documents/no-es-un-uuid");
    expect(garbage.status).toBe(404);
  });

  it("guarda un documento TipTap con varios nodos y lo devuelve igual", async () => {
    const api = await owner();
    const created = await api.post("/api/documents").send({});
    const id = created.body.document.id as string;
    const content = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 1 },
          content: [{ type: "text", text: "Notas" }],
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Detalle" }],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Texto " },
            {
              type: "text",
              text: "con marcas",
              marks: [
                { type: "bold" },
                { type: "italic" },
                { type: "underline" },
                { type: "strike" },
                { type: "code" },
                {
                  type: "link",
                  attrs: {
                    href: "https://noter.dev",
                    target: "_blank",
                    rel: "noopener noreferrer nofollow",
                    class: null,
                  },
                },
              ],
            },
          ],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "Viñeta" }] },
              ],
            },
          ],
        },
        {
          type: "orderedList",
          attrs: { start: 1 },
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "Número" }] },
              ],
            },
          ],
        },
        {
          type: "taskList",
          content: [
            {
              type: "taskItem",
              attrs: { checked: false },
              content: [
                { type: "paragraph", content: [{ type: "text", text: "Pendiente" }] },
              ],
            },
            {
              type: "taskItem",
              attrs: { checked: true },
              content: [
                { type: "paragraph", content: [{ type: "text", text: "Hecho" }] },
              ],
            },
          ],
        },
        {
          type: "codeBlock",
          attrs: { language: "javascript" },
          content: [{ type: "text", text: "const n = 1;" }],
        },
        {
          type: "blockquote",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Una cita" }] },
          ],
        },
        { type: "horizontalRule" },
      ],
    };

    const saved = await api.patch(`/api/documents/${id}`).send({ content });
    expect(saved.status).toBe(200);
    expect(saved.body.document).toEqual({
      id,
      updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });

    const fetched = await api.get(`/api/documents/${id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.document.content).toEqual(content);
  });

  it("cambia de carpeta y deja las posiciones consecutivas", async () => {
    const api = await owner();
    const work = await api.post("/api/folders").send({ name: "Trabajo" });
    const personal = await api.post("/api/folders").send({ name: "Personal" });
    const first = await api.post("/api/documents").send({ title: "Uno", folderId: work.body.folder.id });
    const second = await api.post("/api/documents").send({ title: "Dos", folderId: work.body.folder.id });

    const moved = await api.patch(`/api/documents/${first.body.document.id}`).send({
      folderId: personal.body.folder.id,
      position: 0,
    });
    expect(moved.status).toBe(200);

    const tree = await api.get("/api/tree");
    const docs = tree.body.documents as Array<{ id: string; folderId: string; position: number }>;
    const stayed = docs.find((item) => item.id === second.body.document.id);
    const relocated = docs.find((item) => item.id === first.body.document.id);
    expect(stayed).toMatchObject({ folderId: work.body.folder.id, position: 0 });
    expect(relocated).toMatchObject({ folderId: personal.body.folder.id, position: 0 });
  });

  it("elimina un documento y responde 404 si no existe", async () => {
    const api = await owner();
    const created = await api.post("/api/documents").send({ title: "Ideas" });
    const removed = await api.delete(`/api/documents/${created.body.document.id}`);
    expect(removed.status).toBe(204);
    expect((await api.get(`/api/documents/${created.body.document.id}`)).status).toBe(404);
    expect((await api.delete(`/api/documents/${randomUUID()}`)).status).toBe(404);
  });

  it("rechaza un contenido mayor de 1 MB y acepta uno mayor de 16 KB", async () => {
    const api = await owner();
    const created = await api.post("/api/documents").send({ title: "Grande" });
    const id = created.body.document.id as string;

    const accepted = await api.patch(`/api/documents/${id}`).send({
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "a".repeat(100_000) }] }],
      },
    });
    expect(accepted.status).toBe(200);

    const huge = await api.patch(`/api/documents/${id}`).send({
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "a".repeat(1_200_000) }] }],
      },
    });
    expect(huge.status).toBe(413);
    expect(huge.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });
});
