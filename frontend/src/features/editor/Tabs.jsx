import { useRef, useState } from "react";
import { CloseIcon } from "@/components/icons/Icons";
import { useContextMenu } from "@/components/context-menu/useContextMenu";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { closeTab } from "./autosave";
import { clearDragSession, getDragSession, setDragSession } from "./drag";
import { useEditorStore } from "./store";
import { useEditorUi } from "./useEditorUi";

function unsaved(status) {
  return status === "dirty" || status === "saving" || status === "error";
}

export function Tabs() {
  const openTabs = useEditorStore((state) => state.openTabs);
  const activeTabId = useEditorStore((state) => state.activeTabId);
  const documents = useEditorStore((state) => state.tree.documents);
  const saveStatus = useEditorStore((state) => state.saveStatus);
  const ui = useEditorUi();
  const { open } = useContextMenu();
  const [renamingId, setRenamingId] = useState(null);
  const closing = useRef(new Set());
  const cancelRename = useRef(false);

  async function onClose(id) {
    if (closing.current.has(id)) return;
    closing.current.add(id);
    try {
      await closeTab(id);
    } finally {
      closing.current.delete(id);
    }
  }

  async function closeMany(ids) {
    for (const id of ids) {
      const ok = await closeTab(id);
      if (!ok) return;
    }
  }

  return (
    <div role="tablist" aria-label="Documentos abiertos" className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto md:flex">
      {openTabs.map((id, index) => {
        const document = documents.find((item) => item.id === id);
        const title = document?.title || "Sin título";
        const active = id === activeTabId;
        const pending = unsaved(saveStatus[id]);
        return (
          <div
            key={id}
            role="tab"
            aria-selected={active}
            draggable={renamingId !== id}
            title={title}
            onContextMenu={(event) => {
              if (event.target instanceof Element && event.target.closest("input")) return;
              open(event, [
                ...(document?.role === "editor"
                  ? []
                  : [{ label: "Renombrar", onSelect: () => setRenamingId(id) }]),
                { label: "Cerrar", onSelect: () => onClose(id) },
                {
                  label: "Cerrar las demás",
                  disabled: openTabs.length < 2,
                  onSelect: () => {
                    if (activeTabId !== id) useEditorStore.getState().openDocument(id);
                    closeMany(openTabs.filter((tab) => tab !== id));
                  },
                },
                {
                  label: "Cerrar las de la derecha",
                  disabled: index === openTabs.length - 1,
                  onSelect: () => closeMany(openTabs.slice(index + 1)),
                },
              ]);
            }}
            onAuxClick={(event) => {
              if (event.button === 1) {
                event.preventDefault();
                onClose(id);
              }
            }}
            onMouseDown={(event) => {
              if (event.button === 1) event.preventDefault();
            }}
            onDragStart={(event) => {
              setDragSession({ kind: "tab", id });
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", id);
            }}
            onDragOver={(event) => {
              if (getDragSession()?.kind !== "tab") return;
              event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              const dragged = clearDragSession();
              const fromId = dragged?.kind === "tab" ? dragged.id : null;
              if (fromId) useEditorStore.getState().reorderTabs(fromId, id);
            }}
            className={cn(
              "group flex h-8 max-w-52 shrink-0 items-center gap-1 rounded-md border px-2",
              active ? "border-line bg-bg text-ink" : "border-transparent text-muted",
            )}
          >
            {renamingId === id ? (
              <Input
                aria-label="Título del documento"
                defaultValue={title}
                maxLength={100}
                autoFocus
                className="h-7 w-36 rounded-sm px-2"
                onFocus={(event) => event.target.select()}
                onMouseDown={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    event.currentTarget.blur();
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    cancelRename.current = true;
                    setRenamingId(null);
                  }
                }}
                onBlur={async (event) => {
                  if (cancelRename.current) {
                    cancelRename.current = false;
                    return;
                  }
                  const next = event.currentTarget.value;
                  setRenamingId(null);
                  if (next.trim() && next.trim() !== title) {
                    await useEditorStore.getState().renameDocument(id, next);
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left text-sm"
                onClick={() => ui.openDocument(id)}
              >
                {title}
              </button>
            )}
            <button
              type="button"
              aria-label={`Cerrar ${title}`}
              className="grid size-5 shrink-0 place-items-center rounded-sm hover:bg-line"
              onMouseDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onClose(id);
              }}
            >
              {pending ? (
                <>
                  <span className="size-2 rounded-full bg-current group-hover:hidden" />
                  <CloseIcon className="hidden size-3.5 group-hover:block" />
                </>
              ) : (
                <CloseIcon className="size-3.5" />
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
