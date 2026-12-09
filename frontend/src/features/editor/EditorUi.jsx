import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { closeTab, discardSave, saveNow } from "./autosave";
import { EditorUiContext } from "./editor-ui-context";
import { useEditorStore } from "./store";
import { descendantFolderIds } from "./tree";

function selectedFolderId() {
  const selected = useEditorStore.getState().selectedItem;
  return selected?.type === "folder" ? selected.id : null;
}

export function EditorUiProvider({ children }) {
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [rename, setRename] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const createItem = useCallback((type, parentId) => {
    useEditorStore.getState().setSidebarOpen(true);
    const parent = parentId === undefined ? selectedFolderId() : parentId;
    const pending =
      type === "folder"
        ? useEditorStore.getState().createFolder(parent)
        : useEditorStore.getState().createDocument(parent);
    setRename({ type, clientKey: pending.clientKey });
    pending.done.then((created) => {
      if (created && type === "document") useEditorStore.getState().openDocument(created.id);
    });
  }, []);

  const openDocument = useCallback(
    (id) => {
      const opened = useEditorStore.getState().openDocument(id);
      if (opened && isMobile) useEditorStore.getState().setSidebarOpen(false);
      return opened;
    },
    [isMobile],
  );

  const finishRename = useCallback(async (type, id, value) => {
    const renamed =
      type === "folder"
        ? await useEditorStore.getState().renameFolder(id, value)
        : await useEditorStore.getState().renameDocument(id, value);
    setRename((current) => (current?.type === type ? null : current));
    return renamed;
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      if (pendingDelete.type === "document") {
        const status = useEditorStore.getState().saveStatus[pendingDelete.id];
        if (status && status !== "saved") {
          const saved = await saveNow(pendingDelete.id);
          if (!saved && useEditorStore.getState().saveStatus[pendingDelete.id] !== "saved") return;
        }
        discardSave(pendingDelete.id);
        const removed = await useEditorStore.getState().deleteDocument(pendingDelete.id);
        if (removed) setPendingDelete(null);
        return;
      }
      const state = useEditorStore.getState();
      const folderIds = new Set([pendingDelete.id, ...descendantFolderIds(state.tree.folders, pendingDelete.id)]);
      const docIds = state.tree.documents
        .filter((document) => folderIds.has(document.folderId))
        .map((document) => document.id);
      for (const id of docIds) {
        const status = useEditorStore.getState().saveStatus[id];
        if (status && status !== "saved") {
          const saved = await saveNow(id);
          if (!saved && useEditorStore.getState().saveStatus[id] !== "saved") return;
        }
      }
      docIds.forEach((id) => discardSave(id));
      const removed = await useEditorStore.getState().deleteFolder(pendingDelete.id);
      if (removed) setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }, [deleting, pendingDelete]);

  const value = useMemo(
    () => ({
      rename,
      setRename,
      createItem,
      openDocument,
      finishRename,
      askDelete: setPendingDelete,
      closeTab,
    }),
    [rename, createItem, openDocument, finishRename],
  );

  const deleteTitle = pendingDelete?.type === "folder" ? "Eliminar carpeta" : "Eliminar documento";

  return (
    <EditorUiContext.Provider value={value}>
      {children}
      <Modal
        open={Boolean(pendingDelete)}
        title={deleteTitle}
        dismissible={!deleting}
        onClose={() => {
          if (!deleting) setPendingDelete(null);
        }}
        actions={
          <>
            <Button variant="secondary" size="sm" disabled={deleting} onClick={() => setPendingDelete(null)}>
              Cancelar
            </Button>
            <Button variant="danger" size="sm" disabled={deleting} onClick={confirmDelete}>
              {deleting ? <Loader label="Eliminando" /> : "Eliminar"}
            </Button>
          </>
        }
      >
        {pendingDelete?.type === "folder" ? (
          <p>Se eliminará la carpeta y todo su contenido.</p>
        ) : pendingDelete?.shared ? (
          <p>
            Dejarás de ver «{pendingDelete?.title || "Sin título"}». Quien lo creó conserva el documento.
          </p>
        ) : (
          <p>Se eliminará «{pendingDelete?.title || "Sin título"}». Esta acción no se puede deshacer.</p>
        )}
      </Modal>
    </EditorUiContext.Provider>
  );
}
