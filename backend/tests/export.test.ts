import { describe, expect, it } from "vitest";
import { authed, registerUser, sessionCookie, useTestApp } from "./helpers.js";

describe("exportación markdown", () => {
  useTestApp();

  async function owner() {
    return authed(sessionCookie(await registerUser()));
  }

  it("exporta un documento accesible y rechaza el acceso ajeno", async () => {
    const api = await owner();
    const created = await api.post("/api/documents").send({ title: "Exportable" });
    const id = created.body.document.id as string;
    await api.patch(`/api/documents/${id}`).send({
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Hola" }] }],
      },
    });

    const exported = await api.post(`/api/documents/${id}/export/markdown`).send({});
    expect(exported.status).toBe(200);
    expect(exported.headers["content-type"]).toContain("text/markdown");
    expect(exported.text).toContain("Hola");

    const stranger = await owner();
    const denied = await stranger.post(`/api/documents/${id}/export/markdown`).send({});
    expect(denied.status).toBe(404);
  });

  it("usa el contenido enviado en el cuerpo cuando existe", async () => {
    const api = await owner();
    const created = await api.post("/api/documents").send({ title: "En vivo" });
    const id = created.body.document.id as string;

    const exported = await api.post(`/api/documents/${id}/export/markdown`).send({
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Desde el editor" }] }],
      },
    });
    expect(exported.text).toContain("Desde el editor");
  });

  it("devuelve un zip con las notas del usuario", async () => {
    const api = await owner();
    const folder = await api.post("/api/folders").send({ name: "Trabajo" });
    await api.post("/api/documents").send({ title: "Uno", folderId: folder.body.folder.id });
    await api.post("/api/documents").send({ title: "Dos" });

    const zip = await api.get("/api/export/markdown").responseType("blob").buffer(true);
    const data = zip.body as Buffer;
    expect(data.byteLength).toBeGreaterThan(0);
    expect(data[0]).toBe(0x50);
    expect(data[1]).toBe(0x4b);
  });

  it("responde 404 si no hay notas que exportar", async () => {
    const api = await owner();
    const empty = await api.get("/api/export/markdown");
    expect(empty.status).toBe(404);
    expect(empty.body.error.message).toBe("No hay notas para exportar.");
  });
});