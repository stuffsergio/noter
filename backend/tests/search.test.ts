import { describe, expect, it } from "vitest";
import { encodeStateAsUpdate, Doc, XmlElement, XmlText } from "yjs";
import { prisma } from "../src/db.js";
import { authed, registerUser, request, sessionCookie, useTestApp } from "./helpers.js";

function paragraphDoc(text: string) {
  return {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  };
}

function yjsStateFromText(text: string) {
  const ydoc = new Doc();
  const fragment = ydoc.getXmlFragment("default");
  const paragraph = new XmlElement("paragraph");
  const xmlText = new XmlText();
  xmlText.insert(0, text);
  paragraph.insert(0, [xmlText]);
  fragment.insert(0, [paragraph]);
  const state = Buffer.from(encodeStateAsUpdate(ydoc));
  ydoc.destroy();
  return state;
}

describe("búsqueda de notas", () => {
  useTestApp();

  async function account(
    overrides: Partial<{ name: string; username: string; email: string }> = {},
  ) {
    const response = await registerUser(overrides);
    expect(response.status).toBe(201);
    return authed(sessionCookie(response));
  }

  it("exige sesión, ignora consultas cortas y no filtra documentos ajenos", async () => {
    const anonymous = await request.get("/api/search?q=hola");
    expect(anonymous.status).toBe(401);

    const ana = await account();
    const luis = await account({ name: "Luis", username: "luis", email: "luis@ejemplo.com" });

    const created = await ana.post("/api/documents").send({ title: "Privado" });
    const id = created.body.document.id as string;
    await ana.patch(`/api/documents/${id}`).send({ content: paragraphDoc("secreto de ana") });

    expect((await ana.get("/api/search?q=s")).body).toEqual([]);
    expect((await ana.get("/api/search?q=%20")).body).toEqual([]);

    const found = await ana.get("/api/search?q=SECRETO");
    expect(found.status).toBe(200);
    expect(found.body).toEqual([
      {
        id,
        title: "Privado",
        preview: "secreto de ana",
      },
    ]);
    expect(JSON.stringify(found.body)).not.toContain("yjs");
    expect(found.body[0].content).toBeUndefined();

    const foreign = await luis.get("/api/search?q=secreto");
    expect(foreign.status).toBe(200);
    expect(foreign.body).toEqual([]);
  });

  it("encuentra documentos compartidos, lee Yjs si hay estado y limita a 20", async () => {
    const ana = await account();
    const luis = await account({ name: "Luis", username: "luis", email: "luis@ejemplo.com" });

    const shared = await ana.post("/api/documents").send({ title: "Acta" });
    const sharedId = shared.body.document.id as string;
    await ana.patch(`/api/documents/${sharedId}`).send({
      content: paragraphDoc("el presupuesto queda pendiente"),
    });
    await ana.post(`/api/documents/${sharedId}/members`).send({ username: "luis" });

    const luisHits = await luis.get("/api/search?q=presupuesto");
    expect(luisHits.body).toEqual([
      {
        id: sharedId,
        title: "Acta",
        preview: "el presupuesto queda pendiente",
      },
    ]);

    const live = await ana.post("/api/documents").send({ title: "Borrador" });
    const liveId = live.body.document.id as string;
    await ana.patch(`/api/documents/${liveId}`).send({
      content: paragraphDoc("texto antiguo que no debe salir"),
    });
    await prisma.document.update({
      where: { id: liveId },
      data: { yjsState: yjsStateFromText("pasaje vivo con colaboracion") },
    });

    const yjsHits = await ana.get("/api/search?q=colaboracion");
    expect(yjsHits.body).toEqual([
      {
        id: liveId,
        title: "Borrador",
        preview: "pasaje vivo con colaboracion",
      },
    ]);
    const stale = await ana.get("/api/search?q=antiguo");
    expect(stale.body.find((item: { id: string }) => item.id === liveId)).toBeUndefined();

    for (let index = 0; index < 21; index += 1) {
      const extra = await ana.post("/api/documents").send({ title: `Lote ${index}` });
      await ana.patch(`/api/documents/${extra.body.document.id}`).send({
        content: paragraphDoc(`marca comun ${index}`),
      });
    }
    const capped = await ana.get("/api/search?q=marca");
    expect(capped.body).toHaveLength(20);
    expect(capped.body[0].preview.length).toBeLessThan(200);
    expect(capped.body[0].preview.includes("\n")).toBe(false);
  });
});
