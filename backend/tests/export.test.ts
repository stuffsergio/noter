import { describe, expect, it } from "vitest";
import unzipper from "unzipper";
import { authed, registerUser, sessionCookie, useTestApp } from "./helpers.js";

async function listZipEntries(buffer: Buffer) {
  const directory = await unzipper.Open.buffer(buffer);
  return directory.files.map((file: { path: string }) => file.path);
}

describe("exportación markdown", () => {
  useTestApp();

  async function account(label: string) {
    const response = await registerUser({
      name: label,
      username: `${label}_user`,
      email: `${label}@ejemplo.com`,
    });
    expect(response.status).toBe(201);
    return authed(sessionCookie(response));
  }

  it("exporta títulos Unicode sin error 500 y con filename*", async () => {
    const api = await account("ana");
    const created = await api.post("/api/documents").send({ title: "Ideas 🚀" });
    const id = created.body.document.id as string;
    const exported = await api.post(`/api/documents/${id}/export/markdown`).send({});
    expect(exported.status).toBe(200);
    expect(exported.headers["content-disposition"]).toContain("filename*=UTF-8''");
    expect(decodeURIComponent(exported.headers["content-disposition"])).toContain("Ideas");
  });

  it("rechaza exportación ajena y permite al miembro compartido", async () => {
    const ana = await account("ana");
    const luis = await account("luis");
    const created = await ana.post("/api/documents").send({ title: "Privado" });
    const id = created.body.document.id as string;
    await ana.post(`/api/documents/${id}/members`).send({ username: "luis_user" });

    expect((await luis.post(`/api/documents/${id}/export/markdown`).send({})).status).toBe(200);

    const stranger = await account("pepe");
    expect((await stranger.post(`/api/documents/${id}/export/markdown`).send({})).status).toBe(404);
  });

  it("usa el contenido enviado en el cuerpo cuando existe", async () => {
    const api = await account("solo");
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

  it("devuelve un zip válido con varias notas", async () => {
    const api = await account("zipana");
    await api.post("/api/documents").send({ title: "Uno" });
    const zip = await api.get("/api/export/markdown").responseType("blob").buffer(true);
    expect(zip.status).toBe(200);
    expect((zip.body as Buffer)[0]).toBe(0x50);
  });

  it("devuelve un zip solo con notas accesibles y nombres únicos en Windows", async () => {
    const ana = await account("zipana2");
    const luis = await account("zipluis");
    const folder = await ana.post("/api/folders").send({ name: "Compartidos conmigo" });
    const child = await ana.post("/api/folders").send({ name: "Proyecto", parentId: folder.body.folder.id });
    await ana.post("/api/documents").send({ title: "Nota", folderId: child.body.folder.id });
    await ana.post("/api/documents").send({ title: "nota", folderId: child.body.folder.id });
    const shared = await ana.post("/api/documents").send({ title: "Compartida" });
    await ana.post(`/api/documents/${shared.body.document.id}/members`).send({ username: "zipluis_user" });
    await luis.post("/api/documents").send({ title: "Solo de Luis" });

    const zip = await ana.get("/api/export/markdown").responseType("blob").buffer(true);
    if (zip.status !== 200) {
      throw new Error(`zip falló: ${zip.status} ${zip.text ?? String(zip.body)}`);
    }
    const entries = await listZipEntries(zip.body as Buffer);
    expect(entries).toContain("Compartidos conmigo (carpeta)/Proyecto/Nota.md");
    expect(entries).toContain("Compartidos conmigo (carpeta)/Proyecto/Nota (2).md");
    expect(entries).toContain("Compartida.md");
    expect(entries.some((entry) => entry.includes("Solo de Luis"))).toBe(false);
    expect(entries.some((entry) => entry.startsWith("Compartidos conmigo/"))).toBe(false);

    const luisZip = await luis.get("/api/export/markdown").responseType("blob").buffer(true);
    const luisEntries = await listZipEntries(luisZip.body as Buffer);
    expect(luisEntries).toContain("Solo de Luis.md");
    expect(luisEntries).toContain("Compartidos conmigo/Compartida.md");
    expect(luisEntries.some((entry) => entry === "Compartida.md")).toBe(false);
  });

  it("responde 404 si no hay notas que exportar", async () => {
    const api = await account("vacia");
    const empty = await api.get("/api/export/markdown");
    expect(empty.status).toBe(404);
    expect(empty.body.error.message).toBe("No hay notas para exportar.");
  });

  it("POST zip respeta contentByDocumentId para notas abiertas", async () => {
    const api = await account("override");
    const created = await api.post("/api/documents").send({ title: "Override" });
    const id = created.body.document.id as string;
    const zip = await api
      .post("/api/export/markdown")
      .send({
        contentByDocumentId: {
          [id]: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Contenido del editor abierto" }],
              },
            ],
          },
        },
      })
      .responseType("blob")
      .buffer(true);
    expect(zip.status).toBe(200);
    const directory = await unzipper.Open.buffer(zip.body as Buffer);
    const file = directory.files.find((entry: { path: string }) => entry.path === "Override.md");
    expect(file).toBeTruthy();
    const text = (await file!.buffer()).toString("utf8");
    expect(text).toContain("Contenido del editor abierto");
  });
});