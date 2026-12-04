import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

type Row = { id: string; position: number };

export function insertAt(ids: string[], movingId: string, position: number) {
  const next = ids.filter((id) => id !== movingId);
  const index = Math.max(0, Math.min(position, next.length));
  next.splice(index, 0, movingId);
  return next;
}

async function writeSequential(
  rows: Row[],
  update: (id: string, position: number) => Promise<void>,
) {
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index]!;
    if (row.position !== index) await update(row.id, index);
  }
}

async function rewritePositions(
  rows: Row[],
  movingId: string,
  position: number | undefined,
  update: (id: string, position: number) => Promise<void>,
) {
  const current = new Map(rows.map((row) => [row.id, row.position]));
  const ids = rows.map((row) => row.id);
  const index = position ?? ids.filter((id) => id !== movingId).length;
  const ordered = insertAt(ids, movingId, index);
  for (let nextIndex = 0; nextIndex < ordered.length; nextIndex += 1) {
    const id = ordered[nextIndex]!;
    if (current.get(id) !== nextIndex) await update(id, nextIndex);
  }
}

export async function compactFolders(tx: Tx, userId: string, parentId: string | null) {
  const rows = await tx.folder.findMany({
    where: { userId, parentId },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: { id: true, position: true },
  });
  await writeSequential(rows, (id, position) =>
    tx.folder.update({ where: { id }, data: { position } }).then(() => undefined),
  );
}

export async function placeFolder(
  tx: Tx,
  userId: string,
  parentId: string | null,
  folderId: string,
  position: number | undefined,
) {
  const rows = await tx.folder.findMany({
    where: { userId, parentId },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: { id: true, position: true },
  });
  await rewritePositions(rows, folderId, position, (id, nextPosition) =>
    tx.folder.update({ where: { id }, data: { position: nextPosition } }).then(() => undefined),
  );
}

export async function compactDocuments(tx: Tx, userId: string, folderId: string | null) {
  const rows = await tx.document.findMany({
    where: { userId, folderId },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: { id: true, position: true },
  });
  await writeSequential(rows, (id, position) =>
    tx.document.update({ where: { id }, data: { position } }).then(() => undefined),
  );
}

export async function placeDocument(
  tx: Tx,
  userId: string,
  folderId: string | null,
  documentId: string,
  position: number | undefined,
) {
  const rows = await tx.document.findMany({
    where: { userId, folderId },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: { id: true, position: true },
  });
  await rewritePositions(rows, documentId, position, (id, nextPosition) =>
    tx.document.update({ where: { id }, data: { position: nextPosition } }).then(() => undefined),
  );
}

export function folderMoveIsInvalid(
  folders: Array<{ id: string; parentId: string | null }>,
  folderId: string,
  newParentId: string,
) {
  if (newParentId === folderId) return true;
  const parents = new Map(folders.map((folder) => [folder.id, folder.parentId]));
  let current: string | null = newParentId;
  const seen = new Set<string>();
  while (current) {
    if (current === folderId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    current = parents.get(current) ?? null;
  }
  return false;
}
