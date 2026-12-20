import { create } from "zustand";
import { randomId } from "@/lib/id";
import {
  createDocument as createDocumentRequest,
  createFolder as createFolderRequest,
  deleteDocument as deleteDocumentRequest,
  deleteFolder as deleteFolderRequest,
  getTree,
  removeMember,
  updateDocument,
  updateFolder,
} from "@/services";
import { accessRole, canEditRole, isGuestRole } from "./access";
import { asDocumentContent, rememberContent } from "./content-cache";
import { loadEditorState, persistEditorState } from "./storage";
import { applyMove, descendantFolderIds, nextPosition } from "./tree";

let currentUserId = null;
let loadToken = 0;
let reportError = () => {};
const creates = new Map();

export function setEditorErrorReporter(fn) {
  reportError = typeof fn === "function" ? fn : () => {};
}

function toastError(error, fallback) {
  reportError({ message: error?.message || fallback, variant: "error" });
}

function persist() {
  if (!currentUserId) return;
  persistEditorState(currentUserId, useEditorStore.getState());
}

function patchDocuments(documents) {
  useEditorStore.setState({ tree: { ...useEditorStore.getState().tree, documents } });
}

function patchFolders(folders) {
  useEditorStore.setState({ tree: { ...useEditorStore.getState().tree, folders } });
}

export const useEditorStore = create((set, get) => ({
  tree: { folders: [], documents: [] },
  treeStatus: "idle",
  expandedFolderIds: [],
  selectedItem: null,
  sidebarOpen: true,
  openTabs: [],
  activeTabId: null,
  saveStatus: {},
  presence: {},
  hiddenIds: [],

  reportError(message) {
    reportError({ message, variant: "error" });
  },

  init(userId) {
    loadToken += 1;
    currentUserId = userId;
    const stored = loadEditorState(userId);
    set({
      tree: { folders: [], documents: [] },
      treeStatus: "loading",
      expandedFolderIds: stored.expandedFolderIds,
      selectedItem: null,
      sidebarOpen: stored.sidebarOpen,
      openTabs: stored.openTabs,
      activeTabId: stored.activeTabId,
      saveStatus: {},
      presence: {},
      hiddenIds: stored.hiddenIds ?? [],
    });
  },

  async loadTree() {
    const token = ++loadToken;
    if (get().treeStatus !== "loading") set({ treeStatus: "loading" });
    try {
      const data = await getTree();
      if (token !== loadToken) return false;
      const folders = data.folders ?? [];
      const documents = data.documents ?? [];
      const ids = new Set(documents.map((document) => document.id));
      const openTabs = get().openTabs.filter((id) => ids.has(id));
      let activeTabId = openTabs.includes(get().activeTabId) ? get().activeTabId : null;
      if (!activeTabId && openTabs.length) activeTabId = openTabs[openTabs.length - 1];
      const saveStatus = {};
      for (const id of openTabs) {
        if (get().saveStatus[id]) saveStatus[id] = get().saveStatus[id];
      }
      set({
        tree: { folders, documents },
        treeStatus: "ready",
        openTabs,
        activeTabId,
        saveStatus,
        selectedItem:
          get().selectedItem &&
          (get().selectedItem.type === "folder"
            ? folders.some((folder) => folder.id === get().selectedItem.id)
            : ids.has(get().selectedItem.id))
            ? get().selectedItem
            : null,
      });
      persist();
      return true;
    } catch (error) {
      if (token !== loadToken) return false;
      set({ treeStatus: "error" });
      toastError(error, "No se han podido cargar los documentos.");
      return false;
    }
  },

  toggleSidebar() {
    set({ sidebarOpen: !get().sidebarOpen });
    persist();
  },

  setSidebarOpen(sidebarOpen) {
    set({ sidebarOpen });
    persist();
  },

  toggleFolder(id) {
    const expanded = get().expandedFolderIds;
    const expandedFolderIds = expanded.includes(id)
      ? expanded.filter((item) => item !== id)
      : [...expanded, id];
    set({ expandedFolderIds, selectedItem: { type: "folder", id } });
    persist();
  },

  selectItem(selectedItem) {
    set({ selectedItem });
  },

  revealFolder(id) {
    if (!id || get().expandedFolderIds.includes(id)) return;
    set({ expandedFolderIds: [...get().expandedFolderIds, id] });
    persist();
  },

  openDocument(id) {
    if (!get().tree.documents.some((document) => document.id === id)) return false;
    const openTabs = get().openTabs.includes(id) ? get().openTabs : [...get().openTabs, id];
    set({ openTabs, activeTabId: id, selectedItem: { type: "document", id } });
    persist();
    return true;
  },

  removeTab(id) {
    if (!get().openTabs.includes(id)) return;
    const index = get().openTabs.indexOf(id);
    const openTabs = get().openTabs.filter((tab) => tab !== id);
    let activeTabId = get().activeTabId;
    if (activeTabId === id) activeTabId = openTabs[index] ?? openTabs[index - 1] ?? null;
    const saveStatus = { ...get().saveStatus };
    delete saveStatus[id];
    set({
      openTabs,
      activeTabId,
      saveStatus,
      selectedItem: get().selectedItem?.id === id ? null : get().selectedItem,
    });
    persist();
  },

  reorderTabs(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const tabs = [...get().openTabs];
    const from = tabs.indexOf(fromId);
    const to = tabs.indexOf(toId);
    if (from < 0 || to < 0) return;
    const [item] = tabs.splice(from, 1);
    tabs.splice(to, 0, item);
    set({ openTabs: tabs });
    persist();
  },

  setSaveStatus(id, status) {
    if (get().saveStatus[id] === status) return;
    set({ saveStatus: { ...get().saveStatus, [id]: status } });
  },

  setPresence(documentId, userIds) {
    const current = get().presence[documentId] ?? [];
    if (current.length === userIds.length && current.every((id, index) => id === userIds[index])) return;
    set({ presence: { ...get().presence, [documentId]: userIds } });
  },

  clearPresence(documentId) {
    if (!get().presence[documentId]) return;
    const presence = { ...get().presence };
    delete presence[documentId];
    set({ presence });
  },

  forgetDocument(id) {
    get().removeTab(id);
    patchDocuments(get().tree.documents.filter((document) => document.id !== id));
  },

  createDocument(folderId) {
    const parentId = folderId ?? null;
    const tempId = `tmp:${randomId()}`;
    const clientKey = randomId();
    const optimistic = {
      id: tempId,
      clientKey,
      folderId: parentId,
      title: "Sin título",
      position: nextPosition(
        get().tree.documents.filter(
          (document) => !isGuestRole(document.role) && (document.folderId ?? null) === parentId,
        ),
      ),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      role: "owner",
      shared: false,
    };
    patchDocuments([...get().tree.documents, optimistic]);
    set({ selectedItem: { type: "document", id: tempId } });
    if (parentId) get().revealFolder(parentId);
    const done = (async () => {
      try {
        const data = await createDocumentRequest({
          title: "Sin título",
          ...(parentId ? { folderId: parentId } : {}),
        });
        const server = data.document;
        const current = get().tree.documents.find((document) => document.id === tempId);
        rememberContent(server.id, asDocumentContent(server.content));
        patchDocuments(
          get().tree.documents.map((document) =>
            document.id === tempId
              ? {
                  id: server.id,
                  clientKey,
                  folderId: server.folderId ?? null,
                  title: current?.title || server.title || "Sin título",
                  position: server.position,
                  createdAt: server.createdAt,
                  updatedAt: server.updatedAt,
                  role: accessRole(server.role),
                  shared: Boolean(server.shared),
                }
              : document,
          ),
        );
        if (get().selectedItem?.id === tempId) set({ selectedItem: { type: "document", id: server.id } });
        const openTabs = get().openTabs.map((id) => (id === tempId ? server.id : id));
        set({
          openTabs,
          activeTabId: get().activeTabId === tempId ? server.id : get().activeTabId,
        });
        persist();
        return { id: server.id, clientKey };
      } catch (error) {
        patchDocuments(get().tree.documents.filter((document) => document.id !== tempId));
        if (get().selectedItem?.id === tempId) set({ selectedItem: null });
        toastError(error, "No se ha podido crear el documento.");
        return null;
      }
    })();
    creates.set(tempId, done);
    return { tempId, clientKey, done };
  },

  createFolder(parentId) {
    const parent = parentId ?? null;
    const tempId = `tmp:${randomId()}`;
    const clientKey = randomId();
    const optimistic = {
      id: tempId,
      clientKey,
      parentId: parent,
      name: "Nueva carpeta",
      position: nextPosition(get().tree.folders.filter((folder) => (folder.parentId ?? null) === parent)),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    patchFolders([...get().tree.folders, optimistic]);
    set({ selectedItem: { type: "folder", id: tempId } });
    if (parent) get().revealFolder(parent);
    const done = (async () => {
      try {
        const data = await createFolderRequest({
          name: "Nueva carpeta",
          ...(parent ? { parentId: parent } : {}),
        });
        const server = data.folder;
        const current = get().tree.folders.find((folder) => folder.id === tempId);
        patchFolders(
          get().tree.folders.map((folder) =>
            folder.id === tempId
              ? {
                  ...server,
                  clientKey,
                  name: current?.name || server.name,
                  parentId: server.parentId ?? null,
                }
              : folder,
          ),
        );
        if (get().selectedItem?.id === tempId) set({ selectedItem: { type: "folder", id: server.id } });
        const expandedFolderIds = get().expandedFolderIds.map((id) => (id === tempId ? server.id : id));
        set({ expandedFolderIds });
        persist();
        return { id: server.id, clientKey };
      } catch (error) {
        patchFolders(get().tree.folders.filter((folder) => folder.id !== tempId));
        if (get().selectedItem?.id === tempId) set({ selectedItem: null });
        toastError(error, "No se ha podido crear la carpeta.");
        return null;
      }
    })();
    creates.set(tempId, done);
    return { tempId, clientKey, done };
  },

  async renameDocument(id, title) {
    const trimmed = title.trim();
    const current = get().tree.documents.find((document) => document.id === id);
    if (!current) return false;
    if (!canEditRole(current.role)) {
      toastError(
        { message: "Solo lectura: no puedes modificar este documento." },
        "Solo lectura: no puedes modificar este documento.",
      );
      return false;
    }
    if (!trimmed) return false;
    if (trimmed.length > 100) {
      toastError(
        { message: "El título debe tener entre 1 y 100 caracteres." },
        "El título debe tener entre 1 y 100 caracteres.",
      );
      return false;
    }
    if (trimmed === current.title) return true;
    const previous = current.title;
    patchDocuments(get().tree.documents.map((document) => (document.id === id ? { ...document, title: trimmed } : document)));
    let realId = id;
    if (id.startsWith("tmp:")) {
      const created = await creates.get(id);
      if (!created) return false;
      realId = created.id;
      const latest = get().tree.documents.find((document) => document.id === realId)?.title;
      if (latest !== trimmed) return true;
    }
    try {
      await updateDocument(realId, { title: trimmed });
      return true;
    } catch (error) {
      patchDocuments(
        get().tree.documents.map((document) =>
          document.id === realId && document.title === trimmed ? { ...document, title: previous } : document,
        ),
      );
      toastError(error, "No se ha podido renombrar el documento.");
      return false;
    }
  },

  async renameFolder(id, name) {
    const trimmed = name.trim();
    const current = get().tree.folders.find((folder) => folder.id === id);
    if (!current) return false;
    if (!trimmed) return false;
    if (trimmed.length > 100) {
      toastError(
        { message: "El nombre debe tener entre 1 y 100 caracteres." },
        "El nombre debe tener entre 1 y 100 caracteres.",
      );
      return false;
    }
    if (trimmed === current.name) return true;
    const previous = current.name;
    patchFolders(get().tree.folders.map((folder) => (folder.id === id ? { ...folder, name: trimmed } : folder)));
    let realId = id;
    if (id.startsWith("tmp:")) {
      const created = await creates.get(id);
      if (!created) return false;
      realId = created.id;
      const latest = get().tree.folders.find((folder) => folder.id === realId)?.name;
      if (latest !== trimmed) return true;
    }
    try {
      await updateFolder(realId, { name: trimmed });
      return true;
    } catch (error) {
      patchFolders(
        get().tree.folders.map((folder) =>
          folder.id === realId && folder.name === trimmed ? { ...folder, name: previous } : folder,
        ),
      );
      toastError(error, "No se ha podido renombrar la carpeta.");
      return false;
    }
  },

  async moveDocument(id, folderId, position) {
    if (id.startsWith("tmp:")) return false;
    const snapshot = get().tree.documents.map((document) => ({ ...document }));
    const current = snapshot.find((document) => document.id === id);
    if (!current || isGuestRole(current.role)) return false;
    const shared = snapshot.filter((document) => isGuestRole(document.role));
    const owned = snapshot.filter((document) => !isGuestRole(document.role));
    const next = applyMove(owned, "document", id, folderId, position);
    patchDocuments([...next, ...shared]);
    if (folderId) get().revealFolder(folderId);
    try {
      await updateDocument(id, { folderId, position });
      return true;
    } catch (error) {
      patchDocuments(snapshot);
      toastError(error, "No se ha podido mover el documento.");
      return false;
    }
  },

  async moveFolder(id, parentId, position) {
    if (id.startsWith("tmp:")) return false;
    const snapshot = get().tree.folders.map((folder) => ({ ...folder }));
    patchFolders(applyMove(snapshot, "folder", id, parentId, position));
    if (parentId) get().revealFolder(parentId);
    try {
      await updateFolder(id, { parentId, position });
      return true;
    } catch (error) {
      patchFolders(snapshot);
      toastError(error, "No se ha podido mover la carpeta.");
      return false;
    }
  },

  hideDocument(id) {
    if (!id || id.startsWith("tmp:") || get().hiddenIds.includes(id)) return;
    set({ hiddenIds: [...get().hiddenIds, id] });
    get().removeTab(id);
    persist();
  },

  unhideDocument(id) {
    if (!get().hiddenIds.includes(id)) return;
    set({ hiddenIds: get().hiddenIds.filter((item) => item !== id) });
    persist();
  },

  async deleteDocument(id) {
    const existing = get().tree.documents.find((document) => document.id === id);
    let realId = id;
    if (id.startsWith("tmp:")) {
      const created = await creates.get(id);
      if (!created) return false;
      realId = created.id;
    }
    const snapshot = {
      documents: get().tree.documents.map((document) => ({ ...document })),
      openTabs: get().openTabs,
      activeTabId: get().activeTabId,
      saveStatus: get().saveStatus,
      selectedItem: get().selectedItem,
    };
    patchDocuments(get().tree.documents.filter((document) => document.id !== realId));
    get().removeTab(realId);
    set({ hiddenIds: get().hiddenIds.filter((item) => item !== realId) });
    try {
      if (isGuestRole(existing?.role)) {
        if (!currentUserId) throw new Error("No hay sesión.");
        await removeMember(realId, currentUserId);
      } else {
        await deleteDocumentRequest(realId);
      }
      persist();
      return true;
    } catch (error) {
      patchDocuments(snapshot.documents);
      set({
        openTabs: snapshot.openTabs,
        activeTabId: snapshot.activeTabId,
        saveStatus: snapshot.saveStatus,
        selectedItem: snapshot.selectedItem,
      });
      persist();
      toastError(error, "No se ha podido eliminar el documento.");
      return false;
    }
  },

  async deleteFolder(id) {
    let realId = id;
    if (id.startsWith("tmp:")) {
      const created = await creates.get(id);
      if (!created) return false;
      realId = created.id;
    }
    const folderIds = new Set([realId, ...descendantFolderIds(get().tree.folders, realId)]);
    const docIds = get()
      .tree.documents.filter((document) => folderIds.has(document.folderId))
      .map((document) => document.id);
    const snapshot = {
      folders: get().tree.folders.map((folder) => ({ ...folder })),
      documents: get().tree.documents.map((document) => ({ ...document })),
      openTabs: get().openTabs,
      activeTabId: get().activeTabId,
      saveStatus: get().saveStatus,
      selectedItem: get().selectedItem,
      expandedFolderIds: get().expandedFolderIds,
    };
    patchFolders(get().tree.folders.filter((folder) => !folderIds.has(folder.id)));
    patchDocuments(get().tree.documents.filter((document) => !folderIds.has(document.folderId)));
    for (const docId of docIds) get().removeTab(docId);
    set({
      expandedFolderIds: get().expandedFolderIds.filter((folderId) => !folderIds.has(folderId)),
      selectedItem: get().selectedItem && folderIds.has(get().selectedItem.id) ? null : get().selectedItem,
    });
    persist();
    try {
      await deleteFolderRequest(realId);
      return docIds;
    } catch (error) {
      set({
        tree: { folders: snapshot.folders, documents: snapshot.documents },
        openTabs: snapshot.openTabs,
        activeTabId: snapshot.activeTabId,
        saveStatus: snapshot.saveStatus,
        selectedItem: snapshot.selectedItem,
        expandedFolderIds: snapshot.expandedFolderIds,
      });
      persist();
      toastError(error, "No se ha podido eliminar la carpeta.");
      return null;
    }
  },
}));
