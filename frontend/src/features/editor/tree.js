export function byPosition(a, b) {
  return a.position - b.position || a.id.localeCompare(b.id);
}

export function parentOf(item, type) {
  if (type === "folder") return item.parentId ?? null;
  return item.folderId ?? null;
}

export function siblings(items, type, parentId) {
  const parent = parentId ?? null;
  return items.filter((item) => parentOf(item, type) === parent).sort(byPosition);
}

export function insertionIndex(items, type, parentId, targetId, placeAfter, movingId) {
  const list = siblings(items, type, parentId).filter((item) => item.id !== movingId);
  if (!targetId) return list.length;
  let index = list.findIndex((item) => item.id === targetId);
  if (index < 0) return list.length;
  if (placeAfter) index += 1;
  return index;
}

export function folderContains(folders, folderId, parentId) {
  if (parentId == null) return false;
  let current = parentId;
  const parents = new Map(folders.map((folder) => [folder.id, folder.parentId ?? null]));
  const seen = new Set();
  while (current) {
    if (current === folderId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    current = parents.get(current) ?? null;
  }
  return false;
}

export function descendantFolderIds(folders, id) {
  const ids = [];
  const walk = (parentId) => {
    for (const folder of folders) {
      if ((folder.parentId ?? null) === parentId) {
        ids.push(folder.id);
        walk(folder.id);
      }
    }
  };
  walk(id);
  return ids;
}

export function sameSpot(items, type, id, parentId, position) {
  const moving = items.find((item) => item.id === id);
  if (!moving) return true;
  if (parentOf(moving, type) !== (parentId ?? null)) return false;
  const index = siblings(items, type, parentId).findIndex((item) => item.id === id);
  return index === position;
}

export function applyMove(items, type, id, parentId, position) {
  const moving = items.find((item) => item.id === id);
  if (!moving) return items;
  const oldParent = parentOf(moving, type);
  const nextParent = parentId ?? null;
  const key = type === "folder" ? "parentId" : "folderId";
  const next = items.map((item) => ({ ...item }));

  const reindex = (parent, include) => {
    const group = next.filter((item) => (item[key] ?? null) === parent && item.id !== id);
    if (include) {
      const copy = next.find((item) => item.id === id);
      copy[key] = nextParent;
      const index = Math.max(0, Math.min(position, group.length));
      group.splice(index, 0, copy);
    }
    group.forEach((item, index) => {
      item.position = index;
    });
  };

  reindex(nextParent, true);
  if (oldParent !== nextParent) reindex(oldParent, false);
  return next;
}

function endPosition(items, type, parentId, movingId) {
  return siblings(items, type, parentId).filter((item) => item.id !== movingId).length;
}

export function resolveDrop(tree, drag, hint) {
  if (!drag || drag.kind !== "item" || drag.id.startsWith("tmp:")) return null;
  if (
    drag.type === "document" &&
    ["editor", "viewer"].includes(tree.documents.find((document) => document.id === drag.id)?.role)
  ) {
    return null;
  }
  const items = drag.type === "folder" ? tree.folders : tree.documents;

  const finish = (parentId, position) => {
    if (drag.type === "folder" && folderContains(tree.folders, drag.id, parentId)) return null;
    if (sameSpot(items, drag.type, drag.id, parentId, position)) return null;
    return { type: drag.type, id: drag.id, parentId, position };
  };

  if (hint.mode === "root") return finish(null, endPosition(items, drag.type, null, drag.id));
  if (hint.mode === "inside") return finish(hint.targetId, endPosition(items, drag.type, hint.targetId, drag.id));

  if (hint.targetType !== drag.type) {
    if (drag.type === "document" && hint.targetType === "folder") {
      return finish(hint.target.id, endPosition(items, "document", hint.target.id, drag.id));
    }
    if (drag.type === "folder" && hint.targetType === "document") {
      const parentId = hint.target.folderId ?? null;
      return finish(parentId, endPosition(items, "folder", parentId, drag.id));
    }
    return null;
  }

  if (hint.target.id === drag.id) return null;
  const parentId = parentOf(hint.target, drag.type);
  const position = insertionIndex(items, drag.type, parentId, hint.target.id, hint.mode === "after", drag.id);
  return finish(parentId, position);
}

export function nextPosition(items) {
  return items.reduce((max, item) => Math.max(max, item.position), -1) + 1;
}
