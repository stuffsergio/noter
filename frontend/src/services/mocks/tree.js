import { delay, fail, now, readDb, requireUser, uid, writeDb } from "./db";
import { documentShared, presentDocument } from "./documents";

function nextPosition(items) {
  return items.reduce((max, item) => Math.max(max, item.position), -1) + 1;
}

export async function getTree() {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const folders = db.folders
    .filter((folder) => folder.userId === user.id)
    .map((folder) => {
      const copy = { ...folder };
      delete copy.userId;
      return copy;
    });
  const documents = db.documents
    .filter((document) => document.userId === user.id)
    .map((document) =>
      presentDocument(document, {
        withContent: false,
        role: "owner",
        shared: documentShared(db, document.id),
      }),
    );
  const memberships = (db.members ?? []).filter((item) => item.userId === user.id);
  const shared = memberships
    .map((membership) => {
      const document = db.documents.find((item) => item.id === membership.documentId);
      if (!document || document.userId === user.id) return null;
      return presentDocument(document, {
        withContent: false,
        role: membership.role === "viewer" ? "viewer" : "editor",
        shared: true,
      });
    })
    .filter(Boolean);
  return { folders, documents: [...documents, ...shared] };
}

export async function createFolder(data) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const name = (data.name ?? "").trim();
  if (name.length < 1 || name.length > 100) {
    fail(400, "VALIDATION_ERROR", "Revisa los campos.", {
      name: "El nombre debe tener entre 1 y 100 caracteres.",
    });
  }
  const parentId = data.parentId ?? null;
  if (parentId && !db.folders.some((folder) => folder.id === parentId && folder.userId === user.id)) {
    fail(404, "NOT_FOUND", "No se ha encontrado la carpeta.");
  }
  const siblings = db.folders.filter(
    (folder) => folder.userId === user.id && folder.parentId === parentId,
  );
  const folder = {
    id: uid(),
    userId: user.id,
    parentId,
    name,
    position: nextPosition(siblings),
    createdAt: now(),
    updatedAt: now(),
  };
  db.folders.push(folder);
  writeDb(db);
  const copy = { ...folder };
  delete copy.userId;
  return { folder: copy };
}

function descendants(folders, id) {
  const children = folders.filter((folder) => folder.parentId === id);
  return children.flatMap((child) => [child.id, ...descendants(folders, child.id)]);
}

export async function updateFolder(id, data) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const folder = db.folders.find((item) => item.id === id && item.userId === user.id);
  if (!folder) fail(404, "NOT_FOUND", "No se ha encontrado la carpeta.");
  if (data.name != null) {
    const name = data.name.trim();
    if (name.length < 1 || name.length > 100) {
      fail(400, "VALIDATION_ERROR", "Revisa los campos.", {
        name: "El nombre debe tener entre 1 y 100 caracteres.",
      });
    }
    folder.name = name;
  }
  if (data.parentId !== undefined && data.parentId !== folder.parentId) {
    const parentId = data.parentId;
    if (parentId === id || descendants(db.folders, id).includes(parentId)) {
      fail(400, "INVALID_MOVE", "No puedes mover una carpeta dentro de sí misma.");
    }
    if (parentId && !db.folders.some((item) => item.id === parentId && item.userId === user.id)) {
      fail(404, "NOT_FOUND", "No se ha encontrado la carpeta.");
    }
    folder.parentId = parentId;
  }
  if (typeof data.position === "number") folder.position = data.position;
  folder.updatedAt = now();
  writeDb(db);
  const copy = { ...folder };
  delete copy.userId;
  return { folder: copy };
}

export async function deleteFolder(id) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const folder = db.folders.find((item) => item.id === id && item.userId === user.id);
  if (!folder) fail(404, "NOT_FOUND", "No se ha encontrado la carpeta.");
  const ids = new Set([id, ...descendants(db.folders, id)]);
  const removedDocIds = new Set(
    db.documents.filter((item) => ids.has(item.folderId)).map((item) => item.id),
  );
  db.folders = db.folders.filter((item) => !ids.has(item.id));
  db.documents = db.documents.filter((item) => !ids.has(item.folderId));
  db.members = (db.members ?? []).filter((item) => !removedDocIds.has(item.documentId));
  db.invites = (db.invites ?? []).filter((item) => !removedDocIds.has(item.documentId));
  writeDb(db);
  return null;
}
