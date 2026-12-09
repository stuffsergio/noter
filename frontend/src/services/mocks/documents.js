import { isValidEmail, normalizeEmail } from "@/lib/validators";
import { delay, fail, now, readDb, requireUser, uid, writeDb } from "./db";

const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

function nextPosition(items) {
  return items.reduce((max, item) => Math.max(max, item.position), -1) + 1;
}

export function presentDocument(document, { withContent = true, role = "owner", shared = false } = {}) {
  const rest = { ...document, role, shared: Boolean(shared) };
  delete rest.userId;
  if (!withContent) delete rest.content;
  if (role === "editor") rest.folderId = null;
  return rest;
}

export function findAccess(db, user, documentId) {
  const document = db.documents.find((item) => item.id === documentId);
  if (!document) return null;
  if (document.userId === user.id) return { document, role: "owner" };
  const member = (db.members ?? []).find(
    (item) => item.documentId === documentId && item.userId === user.id,
  );
  if (!member) return null;
  return { document, role: "editor" };
}

export function documentShared(db, documentId) {
  return (db.members ?? []).some((item) => item.documentId === documentId);
}

function memberUser(user) {
  return { id: user.id, name: user.name, username: user.username };
}

function requireAccess(db, user, documentId) {
  const access = findAccess(db, user, documentId);
  if (!access) fail(404, "NOT_FOUND", "No se ha encontrado el documento.");
  return access;
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function findInvitee(db, user, data) {
  const username = text(data?.username).toLowerCase();
  const email = text(data?.email);
  if (!username && !email) fail(400, "VALIDATION_ERROR", "Escribe un usuario o un email.");
  if (username && email) fail(400, "VALIDATION_ERROR", "Indica un usuario o un email.");
  if (email) {
    const normalized = normalizeEmail(email);
    if (!isValidEmail(normalized)) fail(400, "VALIDATION_ERROR", "Introduce un email válido.");
    if (normalized === normalizeEmail(user.email)) {
      fail(400, "VALIDATION_ERROR", "No puedes compartirlo contigo.");
    }
    const found = db.users.find((item) => item.email === normalized);
    if (found?.id === user.id) fail(400, "VALIDATION_ERROR", "No puedes compartirlo contigo.");
    if (!found) fail(404, "NOT_FOUND", "No hay ninguna cuenta con ese usuario o email.");
    return found;
  }
  if (username === user.username) fail(400, "VALIDATION_ERROR", "No puedes compartirlo contigo.");
  if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
    fail(400, "VALIDATION_ERROR", "Ese nombre de usuario no es válido.");
  }
  const found = db.users.find((item) => item.username === username);
  if (!found) fail(404, "NOT_FOUND", "No hay ninguna cuenta con ese usuario o email.");
  if (found.id === user.id) fail(400, "VALIDATION_ERROR", "No puedes compartirlo contigo.");
  return found;
}

export async function createDocument(data) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const title = (data.title ?? "Sin título").trim() || "Sin título";
  if (title.length > 100) {
    fail(400, "VALIDATION_ERROR", "Revisa los campos.", {
      title: "El título debe tener como máximo 100 caracteres.",
    });
  }
  const folderId = data.folderId ?? null;
  if (folderId && !db.folders.some((folder) => folder.id === folderId && folder.userId === user.id)) {
    fail(404, "NOT_FOUND", "No se ha encontrado la carpeta.");
  }
  const siblings = db.documents.filter(
    (document) => document.userId === user.id && document.folderId === folderId,
  );
  const document = {
    id: uid(),
    userId: user.id,
    folderId,
    title,
    content: EMPTY_DOC,
    position: nextPosition(siblings),
    createdAt: now(),
    updatedAt: now(),
  };
  db.documents.push(document);
  writeDb(db);
  return { document: presentDocument(document, { role: "owner", shared: false }) };
}

export async function getDocument(id) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const access = requireAccess(db, user, id);
  return {
    document: presentDocument(access.document, {
      role: access.role,
      shared: access.role === "editor" || documentShared(db, id),
    }),
  };
}

export async function updateDocument(id, data) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const access = requireAccess(db, user, id);
  const moving = data.folderId !== undefined || typeof data.position === "number";
  if (access.role !== "owner" && moving) {
    fail(403, "FORBIDDEN", "Solo quien lo creó puede mover el documento.");
  }
  const document = access.document;
  if (data.title != null) {
    const title = data.title.trim();
    if (title.length < 1 || title.length > 100) {
      fail(400, "VALIDATION_ERROR", "Revisa los campos.", {
        title: "El título debe tener entre 1 y 100 caracteres.",
      });
    }
    document.title = title;
  }
  if (data.folderId !== undefined) document.folderId = data.folderId;
  if (typeof data.position === "number") document.position = data.position;
  if (data.content != null) {
    if (data.content?.type !== "doc") {
      fail(400, "VALIDATION_ERROR", "El contenido no es válido.");
    }
    document.content = data.content;
  }
  document.updatedAt = now();
  writeDb(db);
  return { document: { id: document.id, updatedAt: document.updatedAt } };
}

export async function deleteDocument(id) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const access = requireAccess(db, user, id);
  if (access.role !== "owner") {
    fail(403, "FORBIDDEN", "Solo quien lo creó puede eliminar el documento.");
  }
  db.documents = db.documents.filter((item) => item.id !== id);
  db.members = (db.members ?? []).filter((item) => item.documentId !== id);
  writeDb(db);
  return null;
}

export async function listMembers(documentId) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const access = requireAccess(db, user, documentId);
  const owner = db.users.find((item) => item.id === access.document.userId);
  const editors = (db.members ?? [])
    .filter((item) => item.documentId === documentId)
    .map((item) => {
      const account = db.users.find((entry) => entry.id === item.userId);
      if (!account) return null;
      return { user: memberUser(account), role: "editor", createdAt: item.createdAt };
    })
    .filter(Boolean);
  const members = [];
  if (owner) {
    members.push({
      user: memberUser(owner),
      role: "owner",
      createdAt: access.document.createdAt,
    });
  }
  members.push(...editors);
  return { members };
}

export async function addMember(documentId, data) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const access = requireAccess(db, user, documentId);
  if (access.role !== "owner") fail(403, "FORBIDDEN", "Solo quien lo creó puede compartir.");
  const invitee = findInvitee(db, user, data);
  const already = (db.members ?? []).some(
    (item) => item.documentId === documentId && item.userId === invitee.id,
  );
  if (already) fail(409, "ALREADY_MEMBER", "Esa persona ya tiene acceso.");
  const createdAt = now();
  db.members.push({
    id: uid(),
    documentId,
    userId: invitee.id,
    role: "editor",
    createdAt,
  });
  writeDb(db);
  return { member: { user: memberUser(invitee), role: "editor", createdAt } };
}

export async function removeMember(documentId, userId) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const access = requireAccess(db, user, documentId);
  const leaving = userId === user.id && access.role === "editor";
  if (!leaving && access.role !== "owner") {
    fail(403, "FORBIDDEN", "Solo quien lo creó puede compartir.");
  }
  if (userId === access.document.userId) {
    fail(400, "VALIDATION_ERROR", "No puedes quitar a quien creó el documento.");
  }
  const members = db.members ?? [];
  const index = members.findIndex((item) => item.documentId === documentId && item.userId === userId);
  if (index < 0) fail(404, "NOT_FOUND", "Esa persona no tiene acceso.");
  members.splice(index, 1);
  db.members = members;
  writeDb(db);
  return null;
}
