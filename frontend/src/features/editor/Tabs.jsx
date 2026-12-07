import { useRef, useState } from "react";
import { CloseIcon } from "@/components/icons/Icons";
import { useContextMenu } from "@/components/context-menu/useContextMenu";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { closeTab } from "./autosave";
import { clearDragSession, getDragSession, setDragSession } from "./drag";
import { useEditorStore } from "./store";
import { useEditorUi } from "./useEditorUi";

// Borde de la pestaña activa: el mismo hilo que rodea la hoja, solo arriba y a los lados (abajo continúa la hoja).
const TAB_EDGE = "shadow-[0_-1px_0_rgba(5,5,5,0.04),-1px_0_0_rgba(5,5,5,0.04),1px_0_0_rgba(5,5,5,0.04)]";
// Curva que une la pestaña activa con el borde de la hoja, a cada lado.
const FILLET = "pointer-events-none absolute bottom-0 size-3";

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
    // Las pestañas se apoyan en el borde de arriba de la hoja. El margen de la izquierda deja sitio a la
    // esquina redondeada de la hoja y a las curvas de la pestaña activa.
    <div role="tablist" aria-label="Documentos abiertos" className="hidden min-w-0 flex-1 items-end gap-0.5 self-stretch overflow-x-auto pr-2 pl-5 md:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
            // La activa es blanca y se une a la hoja: esquinas redondeadas arriba y dos curvas hacia fuera abajo.
            // Las demás quedan sobre el gris y, al pasar el ratón, muestran un fondo suave que no toca la hoja.
            className={cn(
              "group relative flex h-9 max-w-52 shrink-0 items-center gap-1 pr-2 pb-0.5 pl-3.5 transition-colors duration-150",
              active
                ? cn(TAB_EDGE, "z-10 rounded-t-[12px] bg-bg text-ink")
                : "isolate text-ink/60 before:absolute before:inset-x-0 before:top-1 before:bottom-1.5 before:-z-10 before:rounded-[10px] before:transition-colors before:duration-150 hover:text-ink hover:before:bg-ink/[0.05]",
            )}
          >
            {active ? (
              <>
                <span aria-hidden="true" className={cn(FILLET, "-left-3 [background:radial-gradient(circle_at_0_0,transparent_12px,var(--color-bg)_12.5px)]")} />
                <span aria-hidden="true" className={cn(FILLET, "-right-3 [background:radial-gradient(circle_at_100%_0,transparent_12px,var(--color-bg)_12.5px)]")} />
              </>
            ) : null}
            {renamingId === id ? (
              <Input
                aria-label="Título del documento"
                defaultValue={title}
                maxLength={100}
                autoFocus
                className="h-6 w-36 rounded-full px-2 text-sm"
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
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full transition-[opacity,background-color] duration-150 hover:bg-ink/[0.08]",
                !active && !pending && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
              )}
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
