import { createHash, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../src/db.js";
import { authed, registerUser, sessionCookie, useTestApp } from "./helpers.js";

const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

describe("compartir documentos", () => {
  useTestApp();

  async function account(
    overrides: Partial<{ name: string; username: string; email: string }> = {},
  ) {
    const response = await registerUser(overrides);
    expect(response.status).toBe(201);
    return {
      api: authed(sessionCookie(response)),
      user: response.body.user as { id: string; name: string; username: string; email: string },
    };
  }

  it("comparte por username, el editor edita el mismo JSON y al quitarlo desaparece de su árbol", async () => {
    const ana = await account();
    const luis = await account({ name: "Luis", username: "luis", email: "luis@ejemplo.com" });
    const maria = await account({ name: "Maria", username: "maria", email: "maria@ejemplo.com" });
    const pepe = await account({ name: "Pepe", username: "pepe", email: "pepe@ejemplo.com" });

    const folder = await ana.api.post("/api/folders").send({ name: "Trabajo" });
    const folderId = folder.body.folder.id as string;
    const created = await ana.api.post("/api/documents").send({ title: "Ideas", folderId });
    const id = created.body.document.id as string;

    const before = await ana.api.get(`/api/documents/${id}`);
    expect(before.body.document).toMatchObject({
      role: "owner",
      shared: false,
      folderId,
      content: EMPTY_DOC,
    });
    const ownTree = await ana.api.get("/api/tree");
    expect(ownTree.body.documents.find((item: { id: string }) => item.id === id)).toMatchObject({
      role: "owner",
      shared: false,
      folderId,
    });

    const shared = await ana.api.post(`/api/documents/${id}/members`).send({ username: "Luis" });
    expect(shared.status).toBe(201);
    expect(shared.body).toEqual({
      member: {
        user: { id: luis.user.id, name: "Luis", username: "luis" },
        role: "editor",
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      },
    });
    expect(JSON.stringify(shared.body)).not.toContain("luis@ejemplo.com");

    await new Promise((resolve) => setTimeout(resolve, 20));
    const byEmail = await ana.api
      .post(`/api/documents/${id}/members`)
      .send({ email: "  Maria@Ejemplo.com  " });
    expect(byEmail.status).toBe(201);
    expect(byEmail.body.member.user).toEqual({
      id: maria.user.id,
      name: "Maria",
      username: "maria",
    });
    expect(byEmail.body.member.user.email).toBeUndefined();

    const members = await ana.api.get(`/api/documents/${id}/members`);
    expect(members.status).toBe(200);
    expect(members.body.members[0]).toEqual({
      user: { id: ana.user.id, name: "Ana", username: "ana_dev" },
      role: "owner",
    });
    expect(members.body.members.slice(1)).toEqual([
      {
        user: { id: luis.user.id, name: "Luis", username: "luis" },
        role: "editor",
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      },
      {
        user: { id: maria.user.id, name: "Maria", username: "maria" },
        role: "editor",
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      },
    ]);
    expect(members.body.members[1].createdAt <= members.body.members[2].createdAt).toBe(true);
    const asEditor = await luis.api.get(`/api/documents/${id}/members`);
    expect(asEditor.status).toBe(200);
    expect(asEditor.body.members).toHaveLength(3);
    expect(JSON.stringify(asEditor.body)).not.toContain("@");

    const content = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "juntos" }] }],
    };
    const saved = await luis.api.patch(`/api/documents/${id}`).send({ content, title: "Compartida" });
    expect(saved.status).toBe(200);
    expect(saved.body.document).toEqual({
      id,
      updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });

    const seenByLuis = await luis.api.get(`/api/documents/${id}`);
    expect(seenByLuis.status).toBe(200);
    expect(seenByLuis.body.document).toMatchObject({
      title: "Compartida",
      folderId: null,
      role: "editor",
      shared: true,
      content,
    });
    expect(seenByLuis.body.document.userId).toBeUndefined();
    const seenByAna = await ana.api.get(`/api/documents/${id}`);
    expect(seenByAna.body.document).toMatchObject({
      title: "Compartida",
      folderId,
      role: "owner",
      shared: true,
      content,
    });

    const luisTree = await luis.api.get("/api/tree");
    expect(luisTree.body.folders.map((item: { id: string }) => item.id)).not.toContain(folderId);
    const sharedDoc = luisTree.body.documents.find((item: { id: string }) => item.id === id);
    expect(sharedDoc).toMatchObject({
      title: "Compartida",
      folderId: null,
      role: "editor",
      shared: true,
    });
    expect(sharedDoc.content).toBeUndefined();
    const anaTree = await ana.api.get("/api/tree");
    expect(anaTree.body.documents.find((item: { id: string }) => item.id === id)).toMatchObject({
      folderId,
      role: "owner",
      shared: true,
    });

    const ownFolder = await luis.api.post("/api/folders").send({ name: "Mía" });
    const moved = await luis.api.patch(`/api/documents/${id}`).send({
      folderId: ownFolder.body.folder.id,
      position: 0,
      title: "No debería",
    });
    expect(moved.status).toBe(403);
    expect(moved.body.error).toMatchObject({
      code: "FORBIDDEN",
      message: "Solo quien creó el documento puede moverlo.",
    });
    const onlyPosition = await luis.api.patch(`/api/documents/${id}`).send({ position: 1 });
    expect(onlyPosition.status).toBe(403);
    expect((await ana.api.get(`/api/documents/${id}`)).body.document).toMatchObject({
      title: "Compartida",
      folderId,
      content,
    });

    const removedDoc = await luis.api.delete(`/api/documents/${id}`);
    expect(removedDoc.status).toBe(403);
    expect(removedDoc.body.error).toMatchObject({
      code: "FORBIDDEN",
      message: "Solo quien creó el documento puede eliminarlo.",
    });
    expect((await ana.api.get(`/api/documents/${id}`)).status).toBe(200);

    const invite = await luis.api.post(`/api/documents/${id}/members`).send({ username: "pepe" });
    expect(invite.status).toBe(403);
    expect(invite.body.error.code).toBe("FORBIDDEN");
    const kickMaria = await luis.api.delete(`/api/documents/${id}/members/${maria.user.id}`);
    expect(kickMaria.status).toBe(403);
    const quitSelf = await luis.api.delete(`/api/documents/${id}/members/${luis.user.id}`);
    expect(quitSelf.status).toBe(204);
    expect((await luis.api.get(`/api/documents/${id}`)).status).toBe(404);
    const luisAfterLeave = await luis.api.get("/api/tree");
    expect(luisAfterLeave.body.documents.map((item: { id: string }) => item.id)).not.toContain(id);

    expect((await pepe.api.get(`/api/documents/${id}`)).status).toBe(404);
    expect((await pepe.api.patch(`/api/documents/${id}`).send({ title: "Robado" })).status).toBe(404);
    expect((await pepe.api.delete(`/api/documents/${id}`)).status).toBe(404);
    expect((await pepe.api.get(`/api/documents/${id}/members`)).status).toBe(404);
    const probe = await pepe.api.post(`/api/documents/${id}/members`).send({ username: "nadie_aqui" });
    expect(probe.status).toBe(404);
    expect(probe.body.error.message).toBe("No se ha encontrado el documento.");
    const pepeTree = await pepe.api.get("/api/tree");
    expect(pepeTree.body.documents.map((item: { id: string }) => item.id)).not.toContain(id);
    expect(pepeTree.body.folders.map((item: { id: string }) => item.id)).not.toContain(folderId);

    const dropLuis = await ana.api.delete(`/api/documents/${id}/members/${luis.user.id}`);
    expect(dropLuis.status).toBe(404);
    expect((await maria.api.get(`/api/documents/${id}`)).status).toBe(200);

    const dropMissing = await ana.api.delete(`/api/documents/${id}/members/${randomUUID()}`);
    expect(dropMissing.status).toBe(404);
    const dropOwner = await ana.api.delete(`/api/documents/${id}/members/${ana.user.id}`);
    expect(dropOwner.status).toBe(400);
    expect(dropOwner.body.error).toMatchObject({
      code: "VALIDATION_ERROR",
      message: "No puedes quitar a quien creó el documento.",
    });

    const dropMaria = await ana.api.delete(`/api/documents/${id}/members/${maria.user.id}`);
    expect(dropMaria.status).toBe(204);
    expect((await ana.api.get(`/api/documents/${id}`)).body.document.shared).toBe(false);
    expect(
      (await ana.api.get("/api/tree")).body.documents.find((item: { id: string }) => item.id === id),
    ).toMatchObject({ role: "owner", shared: false, folderId });
  });

  it("rechaza un destino inválido, uno inexistente, a ti mismo y a quien ya es editor", async () => {
    const ana = await account();
    const luis = await account({ name: "Luis", username: "luis", email: "luis@ejemplo.com" });
    const created = await ana.api.post("/api/documents").send({ title: "Ideas" });
    const id = created.body.document.id as string;

    const empty = await ana.api.post(`/api/documents/${id}/members`).send({});
    expect(empty.status).toBe(400);
    expect(empty.body.error).toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Indica un usuario o un email.",
    });

    const both = await ana.api
      .post(`/api/documents/${id}/members`)
      .send({ username: "luis", email: "luis@ejemplo.com" });
    expect(both.status).toBe(400);
    expect(both.body.error.code).toBe("VALIDATION_ERROR");
    expect(both.body.error.fields).toEqual({
      username: "Indica un usuario o un email, no los dos.",
      email: "Indica un usuario o un email, no los dos.",
    });

    const badUsername = await ana.api.post(`/api/documents/${id}/members`).send({ username: "Lu" });
    expect(badUsername.status).toBe(400);
    expect(badUsername.body.error.fields.username).toBe(
      "Usa de 3 a 30 caracteres: letras minúsculas, números, _ o -.",
    );
    const badEmail = await ana.api.post(`/api/documents/${id}/members`).send({ email: "no-es-email" });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body.error.fields.email).toBe("Introduce un email válido.");

    const missingUser = await ana.api
      .post(`/api/documents/${id}/members`)
      .send({ username: "nadie_aqui" });
    expect(missingUser.status).toBe(404);
    expect(missingUser.body.error).toMatchObject({
      code: "NOT_FOUND",
      message: "No hay ninguna cuenta con ese usuario o email.",
    });
    const missingEmail = await ana.api
      .post(`/api/documents/${id}/members`)
      .send({ email: "no@existe.com" });
    expect(missingEmail.status).toBe(404);
    expect(missingEmail.body.error.message).toBe("No hay ninguna cuenta con ese usuario o email.");

    const selfName = await ana.api.post(`/api/documents/${id}/members`).send({ username: "ANA_DEV" });
    expect(selfName.status).toBe(400);
    expect(selfName.body.error).toMatchObject({
      code: "VALIDATION_ERROR",
      message: "No puedes compartirlo contigo.",
    });
    const selfEmail = await ana.api
      .post(`/api/documents/${id}/members`)
      .send({ email: " Ana@Ejemplo.com " });
    expect(selfEmail.status).toBe(400);
    expect(selfEmail.body.error.message).toBe("No puedes compartirlo contigo.");

    const added = await ana.api.post(`/api/documents/${id}/members`).send({ email: "LUIS@ejemplo.com" });
    expect(added.status).toBe(201);
    expect(added.body.member.user.username).toBe("luis");
    const again = await ana.api.post(`/api/documents/${id}/members`).send({ username: "luis" });
    expect(again.status).toBe(409);
    expect(again.body.error).toMatchObject({
      code: "ALREADY_MEMBER",
      message: "Esa persona ya tiene acceso.",
    });

    const luisView = await luis.api.get(`/api/documents/${id}`);
    expect(luisView.body.document).toMatchObject({
      folderId: null,
      role: "editor",
      shared: true,
      title: "Ideas",
      content: EMPTY_DOC,
    });
    const luisTree = await luis.api.get("/api/tree");
    expect(luisTree.body.documents).toEqual([
      expect.objectContaining({ id, folderId: null, role: "editor", shared: true, title: "Ideas" }),
    ]);
    expect(luisTree.body.documents[0].content).toBeUndefined();

    expect((await ana.api.get(`/api/documents/${randomUUID()}/members`)).status).toBe(404);
    expect((await luis.api.post(`/api/documents/${randomUUID()}/members`).send({ username: "ana_dev" })).status).toBe(
      404,
    );
  });

  it("invita como solo lectura, cambia el rol y el viewer no edita ni invita", async () => {
    const ana = await account();
    const luis = await account({ name: "Luis", username: "luis", email: "luis@ejemplo.com" });
    const created = await ana.api.post("/api/documents").send({ title: "Acta" });
    const id = created.body.document.id as string;

    const invited = await ana.api
      .post(`/api/documents/${id}/members`)
      .send({ username: "luis", role: "viewer" });
    expect(invited.status).toBe(201);
    expect(invited.body.member.role).toBe("viewer");

    const seen = await luis.api.get(`/api/documents/${id}`);
    expect(seen.status).toBe(200);
    expect(seen.body.document).toMatchObject({
      title: "Acta",
      folderId: null,
      role: "viewer",
      shared: true,
      content: EMPTY_DOC,
    });
    const luisTree = await luis.api.get("/api/tree");
    expect(luisTree.body.documents.find((item: { id: string }) => item.id === id)).toMatchObject({
      role: "viewer",
      shared: true,
      folderId: null,
    });

    const edit = await luis.api.patch(`/api/documents/${id}`).send({ title: "Cambiado" });
    expect(edit.status).toBe(403);
    expect(edit.body.error).toMatchObject({
      code: "FORBIDDEN",
      message: "Solo lectura: no puedes modificar este documento.",
    });
    const contentEdit = await luis.api.patch(`/api/documents/${id}`).send({ content: EMPTY_DOC });
    expect(contentEdit.status).toBe(403);
    expect((await ana.api.get(`/api/documents/${id}`)).body.document.title).toBe("Acta");

    const inviteOther = await luis.api.post(`/api/documents/${id}/members`).send({ username: "ana_dev" });
    expect(inviteOther.status).toBe(403);
    const changeOwn = await luis.api
      .patch(`/api/documents/${id}/members/${luis.user.id}`)
      .send({ role: "editor" });
    expect(changeOwn.status).toBe(403);

    const promoted = await ana.api
      .patch(`/api/documents/${id}/members/${luis.user.id}`)
      .send({ role: "editor" });
    expect(promoted.status).toBe(200);
    expect(promoted.body.member.role).toBe("editor");
    const renamed = await luis.api.patch(`/api/documents/${id}`).send({ title: "Acta editada" });
    expect(renamed.status).toBe(200);

    const demoted = await ana.api
      .patch(`/api/documents/${id}/members/${luis.user.id}`)
      .send({ role: "viewer" });
    expect(demoted.status).toBe(200);
    expect((await luis.api.get(`/api/documents/${id}`)).body.document.role).toBe("viewer");

    const left = await luis.api.delete(`/api/documents/${id}/members/${luis.user.id}`);
    expect(left.status).toBe(204);
    expect((await luis.api.get(`/api/documents/${id}`)).status).toBe(404);
  });

  it("crea un enlace revocable, guarda solo el hash y deja entrar con el rol del enlace", async () => {
    const ana = await account();
    const luis = await account({ name: "Luis", username: "luis", email: "luis@ejemplo.com" });
    const pepe = await account({ name: "Pepe", username: "pepe", email: "pepe@ejemplo.com" });
    const created = await ana.api.post("/api/documents").send({ title: "Guía" });
    const id = created.body.document.id as string;

    expect((await ana.api.get(`/api/documents/${id}/invite`)).body).toEqual({ invite: null });

    const createdInvite = await ana.api.post(`/api/documents/${id}/invite`).send({ role: "viewer" });
    expect(createdInvite.status).toBe(201);
    const token = createdInvite.body.invite.token as string;
    expect(token).toMatch(/^[A-Za-z0-9_-]{20,128}$/);
    expect(createdInvite.body.invite.role).toBe("viewer");
    expect(JSON.stringify(createdInvite.body)).not.toContain(hashToken(token));

    const stored = await prisma.documentInvite.findUnique({ where: { documentId: id } });
    expect(stored?.tokenHash).toBe(hashToken(token));
    expect(stored?.tokenHash).not.toBe(token);
    expect(JSON.stringify(stored)).not.toContain(token);

    const listed = await ana.api.get(`/api/documents/${id}/invite`);
    expect(listed.body.invite).toEqual({
      role: "viewer",
      createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
    expect(JSON.stringify(listed.body)).not.toContain(token);

    const preview = await luis.api.get(`/api/invites/${token}`);
    expect(preview.status).toBe(200);
    expect(preview.body.invite).toMatchObject({
      documentId: id,
      title: "Guía",
      role: "viewer",
      alreadyMember: false,
      owner: { id: ana.user.id, name: "Ana", username: "ana_dev" },
    });

    const strangerInvite = await luis.api.post(`/api/documents/${id}/invite`).send({ role: "editor" });
    expect(strangerInvite.status).toBe(404);

    const joined = await luis.api.post(`/api/invites/${token}`);
    expect(joined.status).toBe(201);
    expect(joined.body.document).toMatchObject({ id, title: "Guía", role: "viewer" });
    expect((await luis.api.get(`/api/documents/${id}`)).body.document.role).toBe("viewer");
    const viewerInvite = await luis.api.post(`/api/documents/${id}/invite`).send({ role: "editor" });
    expect(viewerInvite.status).toBe(403);

    const again = await luis.api.post(`/api/invites/${token}`);
    expect(again.status).toBe(200);
    expect(again.body.document.role).toBe("viewer");

    const rotated = await ana.api.post(`/api/documents/${id}/invite`).send({ role: "editor" });
    expect(rotated.status).toBe(201);
    const nextToken = rotated.body.invite.token as string;
    expect(nextToken).not.toBe(token);
    expect((await pepe.api.get(`/api/invites/${token}`)).status).toBe(404);
    expect((await pepe.api.post(`/api/invites/${token}`)).status).toBe(404);

    const asEditor = await pepe.api.post(`/api/invites/${nextToken}`);
    expect(asEditor.status).toBe(201);
    expect(asEditor.body.document.role).toBe("editor");

    const revoked = await ana.api.delete(`/api/documents/${id}/invite`);
    expect(revoked.status).toBe(204);
    expect((await ana.api.get(`/api/documents/${id}/invite`)).body).toEqual({ invite: null });
    const stranger = await account({ name: "Eva", username: "eva", email: "eva@ejemplo.com" });
    expect((await stranger.api.post(`/api/invites/${nextToken}`)).status).toBe(404);
    expect((await pepe.api.get(`/api/documents/${id}`)).status).toBe(200);
  });
});

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
