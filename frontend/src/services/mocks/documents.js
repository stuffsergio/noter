import { delay, fail, now, readDb, requireUser, uid, writeDb } from "./db";

const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

function nextPosition(items) {
  return items.reduce((max, item) => Math.max(max, item.position), -1) + 1;
}

function publicDocument(document, { withContent = true } = {}) {
  const rest = { ...document };
  delete rest.userId;
  if (!withContent) delete rest.content;
  return rest;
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
  return { document: publicDocument(document) };
}

export async function getDocument(id) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const document = db.documents.find((item) => item.id === id && item.userId === user.id);
  if (!document) fail(404, "NOT_FOUND", "No se ha encontrado el documento.");
  return { document: publicDocument(document) };
}

export async function updateDocument(id, data) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const document = db.documents.find((item) => item.id === id && item.userId === user.id);
  if (!document) fail(404, "NOT_FOUND", "No se ha encontrado el documento.");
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
  const exists = db.documents.some((item) => item.id === id && item.userId === user.id);
  if (!exists) fail(404, "NOT_FOUND", "No se ha encontrado el documento.");
  db.documents = db.documents.filter((item) => item.id !== id);
  writeDb(db);
  return null;
}
