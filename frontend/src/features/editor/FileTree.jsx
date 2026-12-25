import { useEffect, useRef, useState } from "react";
import { ChevronIcon } from "@/components/icons/Icons";
import { FileIcon, FolderIcon } from "@/components/icons/editor/EditorIcons";
import { playPxiAnimation } from "@/components/icons/animated/pxiPlay";
import { useContextMenu } from "@/components/context-menu/useContextMenu";
import { Input } from "@/components/ui/Input";
import { RAISED } from "@/components/ui/surface";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/cn";
import { downloadDocumentMarkdown } from "./export-markdown";
import { clearDragSession, getDragSession, setDragSession } from "./drag";
import { canEditRole, isGuestRole } from "./access";
import { useEditorStore } from "./store";
import { resolveDrop, siblings } from "./tree";
import { useEditorUi } from "./useEditorUi";

function InlineRename({ value, label, onCommit, onCancel }) {
  const [draft, setDraft] = useState(value);
  const done = useRef(false);

  function commit() {
    if (done.current) return;
    done.current = true;
    onCommit(draft);
  }

  function cancel() {
    if (done.current) return;
    done.current = true;
    onCancel();
  }

  return (
    <Input
      aria-label={label}
      value={draft}
      maxLength={100}
      autoFocus
      className="h-7 rounded-sm px-2"
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event) => event.target.select()}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        } else if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        }
      }}
      onBlur={commit}
    />
  );
}

// Fila del árbol. El documento abierto es una pastilla blanca "levantada" sobre el fondo gris, como la
// pestaña activa; la carpeta seleccionada lleva un fondo suave, y el resto solo lo muestra al pasar el ratón.
function rowClass(active, selected, hintKey, id) {
  return cn(
    "flex h-11 w-full items-center gap-1.5 rounded-md pr-2 text-left text-sm transition-[background-color,color,box-shadow] duration-150 md:h-8 md:text-[14px]",
    active ? cn(RAISED, "text-ink") : selected ? "bg-ink/[0.06] text-ink" : "text-ink/75 hover:bg-ink/[0.04] hover:text-ink",
    hintKey === `${id}:inside` && "bg-accent/10",
    hintKey === `${id}:before` && "shadow-[inset_0_2px_0_0_var(--color-accent)]",
    hintKey === `${id}:after` && "shadow-[inset_0_-2px_0_0_var(--color-accent)]",
  );
}

function ownedTreeOf(tree) {
  return {
    folders: tree.folders,
    documents: tree.documents.filter((document) => !isGuestRole(document.role)),
  };
}

export function FileTree() {
  const push = useToast();
  const tree = useEditorStore((state) => state.tree);
  const expandedFolderIds = useEditorStore((state) => state.expandedFolderIds);
  const activeTabId = useEditorStore((state) => state.activeTabId);
  const selectedItem = useEditorStore((state) => state.selectedItem);
  const { open } = useContextMenu();
  const ui = useEditorUi();
  const [hint, setHint] = useState(null);
  const hiddenIds = useEditorStore((state) => state.hiddenIds);
  const visibleDocuments = tree.documents.filter((document) => !hiddenIds.includes(document.id));
  const ownedTree = ownedTreeOf({
    folders: tree.folders,
    documents: visibleDocuments,
  });
  const sharedDocuments = visibleDocuments
    .filter((document) => isGuestRole(document.role))
    .slice()
    .sort((a, b) => (a.title || "").localeCompare(b.title || "", "es") || a.id.localeCompare(b.id));

  useEffect(() => {
    if (!ui.rename) return undefined;
    const items = ui.rename.type === "folder" ? tree.folders : tree.documents;
    const alive = items.some((item) =>
      ui.rename.clientKey ? item.clientKey === ui.rename.clientKey : item.id === ui.rename.id,
    );
    if (!alive) ui.setRename(null);
  }, [tree, ui]);

  useEffect(() => {
    function clear() {
      clearDragSession();
      setHint(null);
    }
    window.addEventListener("dragend", clear);
    return () => window.removeEventListener("dragend", clear);
  }, []);

  function renaming(item, type) {
    if (!ui.rename || ui.rename.type !== type) return false;
    if (ui.rename.clientKey) return item.clientKey === ui.rename.clientKey;
    return ui.rename.id === item.id;
  }

  function commitRename(type, item, draft) {
    const items = type === "folder" ? useEditorStore.getState().tree.folders : useEditorStore.getState().tree.documents;
    const current =
      items.find((entry) => item.clientKey && entry.clientKey === item.clientKey) ??
      items.find((entry) => entry.id === item.id);
    if (!current) {
      ui.setRename(null);
      return;
    }
    ui.finishRename(type, current.id, draft);
  }

  function allowDrop(event, nextHint) {
    const move = resolveDrop(ownedTree, getDragSession(), nextHint);
    if (!move) {
      setHint(null);
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setHint((current) => (current?.key === nextHint.key ? current : nextHint));
  }

  function drop(event, nextHint) {
    event.preventDefault();
    const move = resolveDrop(ownedTreeOf(useEditorStore.getState().tree), clearDragSession(), nextHint);
    setHint(null);
    if (!move) return;
    if (move.type === "folder") useEditorStore.getState().moveFolder(move.id, move.parentId, move.position);
    else useEditorStore.getState().moveDocument(move.id, move.parentId, move.position);
  }

  function startDrag(event, type, id) {
    setDragSession({ kind: "item", type, id });
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  }

  function documentMenu(event, document) {
    const shared = isGuestRole(document.role);
    open(event, [
      { label: "Abrir", onSelect: () => ui.openDocument(document.id) },
      {
        label: "Exportar Markdown",
        onSelect: async () => {
          try {
            await downloadDocumentMarkdown(document.id, document.title);
          } catch (error) {
            push({
              message: error?.message ?? "No se ha podido exportar la nota.",
              variant: "error",
            });
          }
        },
      },
      ...(canEditRole(document.role)
        ? [{ label: "Renombrar", onSelect: () => ui.setRename({ type: "document", id: document.id }) }]
        : []),
      {
        label: "Ocultar",
        onSelect: () => useEditorStore.getState().hideDocument(document.id),
      },
      {
        label: "Eliminar",
        danger: true,
        onSelect: () =>
          ui.askDelete({
            type: "document",
            id: document.id,
            title: document.title,
            shared,
          }),
      },
    ]);
  }

  function folderMenu(event, folder) {
    open(event, [
      { label: "Nuevo documento", onSelect: () => ui.createItem("document", folder.id) },
      { label: "Nueva carpeta", onSelect: () => ui.createItem("folder", folder.id) },
      { label: "Renombrar", onSelect: () => ui.setRename({ type: "folder", id: folder.id }) },
      { label: "Eliminar", danger: true, onSelect: () => ui.askDelete({ type: "folder", id: folder.id }) },
    ]);
  }

  function renderLevel(parentId, level) {
    const folders = siblings(ownedTree.folders, "folder", parentId);
    const documents = siblings(ownedTree.documents, "document", parentId);
    return (
      <>
        {folders.map((folder) => {
          const openFolder = expandedFolderIds.includes(folder.id);
          const selected = selectedItem?.type === "folder" && selectedItem.id === folder.id;
          return (
            <div key={folder.id}>
              <div
                role="treeitem"
                aria-expanded={openFolder}
                aria-selected={selected}
                data-tree-item
                draggable={!folder.id.startsWith("tmp:") && !renaming(folder, "folder")}
                data-pxi
                className={rowClass(false, selected, hint?.key, folder.id)}
                style={{ paddingLeft: level * 12 + 4 }}
                onClickCapture={(event) => playPxiAnimation(event.currentTarget)}
                onContextMenu={(event) => folderMenu(event, folder)}
                onDragStart={(event) => startDrag(event, "folder", folder.id)}
                onDragOver={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const ratio = (event.clientY - rect.top) / rect.height;
                  const edge = ratio < 0.28 || ratio > 0.72;
                  const next = edge
                    ? {
                        mode: ratio < 0.5 ? "before" : "after",
                        target: folder,
                        targetType: "folder",
                        key: `${folder.id}:${ratio < 0.5 ? "before" : "after"}`,
                      }
                    : { mode: "inside", targetId: folder.id, key: `${folder.id}:inside` };
                  allowDrop(event, next);
                }}
                onDrop={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const ratio = (event.clientY - rect.top) / rect.height;
                  const edge = ratio < 0.28 || ratio > 0.72;
                  drop(
                    event,
                    edge
                      ? {
                          mode: ratio < 0.5 ? "before" : "after",
                          target: folder,
                          targetType: "folder",
                          key: `${folder.id}:edge`,
                        }
                      : { mode: "inside", targetId: folder.id, key: `${folder.id}:inside` },
                  );
                }}
              >
                <button
                  type="button"
                  aria-label={openFolder ? "Contraer carpeta" : "Expandir carpeta"}
                  className="grid size-6 shrink-0 place-items-center rounded-full text-muted transition-colors duration-150 hover:text-ink"
                  onClick={() => useEditorStore.getState().toggleFolder(folder.id)}
                >
                  <ChevronIcon className={cn("size-3.5 transition-transform duration-150", openFolder && "rotate-90")} />
                </button>
                <FolderIcon open={openFolder} className="size-4 shrink-0 text-muted" />
                {renaming(folder, "folder") ? (
                  <InlineRename
                    value={folder.name}
                    label="Nombre de la carpeta"
                    onCommit={(draft) => commitRename("folder", folder, draft)}
                    onCancel={() => ui.setRename(null)}
                  />
                ) : (
                  <button
                    type="button"
                    className="flex h-full min-w-0 flex-1 items-center text-left"
                    onClick={() => {
                      if (!openFolder) useEditorStore.getState().toggleFolder(folder.id);
                      else useEditorStore.getState().selectItem({ type: "folder", id: folder.id });
                    }}
                  >
                    <span className="truncate">{folder.name}</span>
                  </button>
                )}
              </div>
              {openFolder ? renderLevel(folder.id, level + 1) : null}
            </div>
          );
        })}
        {documents.map((document) => {
          const active = document.id === activeTabId;
          return (
            <div
              key={document.id}
              role="treeitem"
              aria-selected={active}
              data-tree-item
              draggable={!document.id.startsWith("tmp:") && !renaming(document, "document")}
              data-pxi
              className={rowClass(active, false, hint?.key, document.id)}
              style={{ paddingLeft: level * 12 + 28 }}
              onClickCapture={(event) => playPxiAnimation(event.currentTarget)}
              onContextMenu={(event) => documentMenu(event, document)}
              onDragStart={(event) => startDrag(event, "document", document.id)}
              onDragOver={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                const after = event.clientY > rect.top + rect.height / 2;
                allowDrop(event, {
                  mode: after ? "after" : "before",
                  target: document,
                  targetType: "document",
                  key: `${document.id}:${after ? "after" : "before"}`,
                });
              }}
              onDrop={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                const after = event.clientY > rect.top + rect.height / 2;
                drop(event, {
                  mode: after ? "after" : "before",
                  target: document,
                  targetType: "document",
                  key: `${document.id}:drop`,
                });
              }}
            >
              <FileIcon className="size-4 shrink-0 text-muted" />
              {renaming(document, "document") ? (
                <InlineRename
                  value={document.title}
                  label="Título del documento"
                  onCommit={(draft) => commitRename("document", document, draft)}
                  onCancel={() => ui.setRename(null)}
                />
              ) : (
                <button
                  type="button"
                  className="flex h-full min-w-0 flex-1 items-center text-left"
                  onClick={() => ui.openDocument(document.id)}
                >
                  <span className="truncate">{document.title}</span>
                </button>
              )}
            </div>
          );
        })}
      </>
    );
  }

  return (
    <div
      role="tree"
      aria-label="Documentos"
      className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto px-2 pt-4 pb-1 md:py-1"
      onContextMenu={(event) => {
        if (event.target instanceof Element && event.target.closest("[data-tree-item]")) return;
        open(event, [
          { label: "Nuevo documento", onSelect: () => ui.createItem("document", null) },
          { label: "Nueva carpeta", onSelect: () => ui.createItem("folder", null) },
        ]);
      }}
      onDragOver={(event) => {
        if (event.target instanceof Element && event.target.closest("[data-tree-item]")) return;
        allowDrop(event, { mode: "root", key: "root" });
      }}
      onDrop={(event) => {
        if (event.target instanceof Element && event.target.closest("[data-tree-item]")) return;
        drop(event, { mode: "root", key: "root" });
      }}
    >
      {renderLevel(null, 0)}
      {sharedDocuments.length ? (
        <div role="group" aria-label="Compartidos contigo" className="mt-4 flex flex-col gap-px">
          <p className="px-3 pt-2 pb-1.5 text-[13px] text-muted">Compartidos contigo</p>
          {sharedDocuments.map((document) => {
            const active = document.id === activeTabId;
            return (
              <div
                key={document.id}
                role="treeitem"
                aria-selected={active}
                data-tree-item
                data-pxi
                className={rowClass(active, false, null, document.id)}
                style={{ paddingLeft: 28 }}
                onClickCapture={(event) => playPxiAnimation(event.currentTarget)}
                onContextMenu={(event) => documentMenu(event, document)}
              >
                <FileIcon className="size-4 shrink-0 text-muted" />
                {renaming(document, "document") ? (
                  <InlineRename
                    value={document.title}
                    label="Título del documento"
                    onCommit={(draft) => commitRename("document", document, draft)}
                    onCancel={() => ui.setRename(null)}
                  />
                ) : (
                  <button
                    type="button"
                    className="flex h-full min-w-0 flex-1 items-center text-left"
                    onClick={() => ui.openDocument(document.id)}
                  >
                    <span className="truncate">{document.title}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
      <div className="min-h-8 flex-1" />
    </div>
  );
}
