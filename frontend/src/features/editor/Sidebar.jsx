import { FileIcon, FolderIcon } from "@/components/icons/Icons";
import { useContextMenu } from "@/components/context-menu/useContextMenu";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { FileTree } from "./FileTree";
import { useEditorStore } from "./store";
import { useEditorUi } from "./useEditorUi";

const skeletonWidths = ["w-3/5", "w-4/5", "w-2/5", "w-3/4", "w-1/2", "w-2/3"];

function IconButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-sm text-ink hover:bg-line/70"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Sidebar({ mobile, open }) {
  const treeStatus = useEditorStore((state) => state.treeStatus);
  const total = useEditorStore(
    (state) => state.tree.folders.length + state.tree.documents.length,
  );
  const ui = useEditorUi();
  const { open: openMenu } = useContextMenu();
  const closed = !open;

  return (
    <>
      {mobile && open ? (
        <button
          type="button"
          aria-label="Cerrar la barra lateral"
          className="fixed top-11 right-0 bottom-0 left-0 z-30 bg-ink/30"
          onClick={() => useEditorStore.getState().setSidebarOpen(false)}
        />
      ) : null}
      <aside
        inert={closed ? true : undefined}
        aria-hidden={closed ? true : undefined}
        className={cn(
          "editor-motion z-40 flex w-[260px] shrink-0 flex-col border-line bg-bg",
          mobile
            ? cn(
                "fixed top-11 bottom-0 left-0 border-r transition-transform duration-300",
                open ? "translate-x-0" : "-translate-x-full",
              )
            : cn(
                "relative h-full overflow-hidden border-r transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                open ? "w-[260px]" : "w-0 border-transparent",
              ),
        )}
      >
        <div className="flex h-full w-[260px] flex-col">
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-2">
            <p className="px-1 font-display text-sm">Archivos</p>
            <div className="flex items-center">
              <IconButton label="Nuevo documento" onClick={() => ui.createItem("document")}>
                <FileIcon className="size-4" />
              </IconButton>
              <IconButton label="Nueva carpeta" onClick={() => ui.createItem("folder")}>
                <FolderIcon className="size-4" />
              </IconButton>
            </div>
          </div>
          {treeStatus === "loading" || treeStatus === "idle" ? (
            <div className="flex flex-col gap-2 px-3 py-3" aria-hidden="true">
              {skeletonWidths.map((width) => (
                <Skeleton key={width} className={cn("h-4", width)} />
              ))}
            </div>
          ) : null}
          {treeStatus === "error" ? (
            <div className="px-4 py-6 text-sm">
              <p>No se han podido cargar los documentos.</p>
              <Button className="mt-3" size="sm" variant="secondary" onClick={() => useEditorStore.getState().loadTree()}>
                Reintentar
              </Button>
            </div>
          ) : null}
          {treeStatus === "ready" && total === 0 ? (
            <div
              className="flex-1 px-4 py-6"
              onContextMenu={(event) =>
                openMenu(event, [
                  { label: "Nuevo documento", onSelect: () => ui.createItem("document", null) },
                  { label: "Nueva carpeta", onSelect: () => ui.createItem("folder", null) },
                ])
              }
            >
              <p className="text-sm text-ink">Todavía no tienes documentos</p>
              <Button className="mt-3" size="sm" onClick={() => ui.createItem("document", null)}>
                Crear el primero
              </Button>
            </div>
          ) : null}
          {treeStatus === "ready" && total > 0 ? <FileTree /> : null}
        </div>
      </aside>
    </>
  );
}
