import type { Folder, User } from "@prisma/client";

export function toUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toFolder(folder: Folder) {
  return {
    id: folder.id,
    name: folder.name,
    parentId: folder.parentId,
    position: folder.position,
    createdAt: folder.createdAt.toISOString(),
    updatedAt: folder.updatedAt.toISOString(),
  };
}

type DocumentRow = {
  id: string;
  title: string;
  folderId: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
  content?: unknown;
};

export function toDocument(document: DocumentRow, includeContent = false) {
  const base = {
    id: document.id,
    title: document.title,
    folderId: document.folderId,
    position: document.position,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
  if (!includeContent) return base;
  return {
    id: base.id,
    title: base.title,
    folderId: base.folderId,
    position: base.position,
    content: document.content,
    createdAt: base.createdAt,
    updatedAt: base.updatedAt,
  };
}

export function toMemberUser(user: { id: string; name: string; username: string }) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
  };
}

export type AccessRole = "owner" | "editor" | "viewer";

export function toAccessibleDocument(
  document: DocumentRow,
  access: { role: AccessRole; shared: boolean },
  includeContent = false,
) {
  const visible = access.role === "owner" ? document : { ...document, folderId: null };
  return {
    ...toDocument(visible, includeContent),
    role: access.role,
    shared: access.shared,
  };
}
