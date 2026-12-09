import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronIcon, FileIcon, FilePlusIcon, FolderIcon, FolderPlusIcon, SettingsIcon } from "@/components/icons/Icons";
import { useContextMenu } from "@/components/context-menu/useContextMenu";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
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
      className="grid size-8 place-items-center rounded-full text-ink/70 transition-colors duration-150 hover:bg-ink/[0.06] hover:text-ink"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function HiddenDocuments() {
  const hiddenIds = useEditorStore((state) => state.hiddenIds);
  const documents = useEditorStore((state) => state.tree.documents);
  const ui = useEditorUi();
  const [openList, setOpenList] = useState(false);
  const hidden = documents.filter((document) => hiddenIds.includes(document.id));

  return (
    <div className="flex flex-col items-end px-3 pb-1">
      <button
        type="button"
        className="flex items-center gap-1 text-[13px] text-muted hover:text-ink"
        aria-expanded={openList}
        onClick={() => setOpenList((value) => !value)}
      >
        Ver ocultos
        <ChevronIcon className={cn("size-3.5 transition-transform", openList && "rotate-90")} />
      </button>
      {openList ? (
        <ul className="mt-1 flex w-full flex-col gap-px">
          {hidden.length === 0 ? (
            <li className="px-2 py-1 text-right text-xs text-muted">No hay documentos ocultos.</li>
          ) : null}
          {hidden.map((document) => (
            <li key={document.id} className="flex items-center gap-1 rounded-sm pr-1 pl-2 hover:bg-ink/[0.04]">
              <button
                type="button"
                className="h-8 min-w-0 flex-1 truncate text-left text-sm"
                onClick={() => ui.openDocument(document.id)}
              >
                {document.title || "Sin título"}
              </button>
              <button
                type="button"
                className="shrink-0 px-2 text-xs text-muted hover:text-ink"
                onClick={() => useEditorStore.getState().unhideDocument(document.id)}
              >
                Mostrar
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ProfileRow() {
  const { user } = useAuth();
  const initial = (user?.name || "N").trim().charAt(0).toUpperCase() || "N";

  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <span
        className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-accent font-display text-sm text-white"
        aria-hidden="true"
      >
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          initial
        )}
      </span>
      <p className="min-w-0 flex-1 truncate text-sm text-ink">{user?.name || "Cuenta"}</p>
      <Link
        to="/settings"
        aria-label="Ajustes"
        title="Ajustes"
        className="grid size-8 shrink-0 place-items-center rounded-full text-ink/70 hover:bg-ink/[0.06] hover:text-ink"
      >
        <SettingsIcon className="size-4" />
      </Link>
    </div>
  );
}

export function Sidebar({ mobile, open }) {
  const treeStatus = useEditorStore((state) => state.treeStatus);
  const total = useEditorStore(
    (state) => state.tree.folders.length + state.tree.documents.length,
  );
  const ui = useEditorUi();
  const { open: openMenu } = useContextMenu();

  if (mobile && !open) return null;

  return (
    <aside
      inert={!open ? true : undefined}
      aria-hidden={!open ? true : undefined}
      aria-label={mobile ? "Explorador de archivos" : undefined}
      className={cn(
        "editor-motion flex shrink-0 flex-col bg-bg md:bg-transparent",
        mobile
          ? "fixed inset-0 z-50 w-full"
          : cn(
              "relative z-40 h-full overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              open ? "w-[260px]" : "w-0",
            ),
      )}
    >
      <div className={cn("flex h-full min-h-0 flex-col", mobile ? "w-full" : "w-[260px]")}>
        <div className="hidden h-11 shrink-0 items-center justify-between pr-2 pl-5 md:flex">
          <p className="text-[13px] text-muted">Archivos</p>
          <div className="flex items-center">
            <IconButton label="Nuevo documento" onClick={() => ui.createItem("document")}>
              <FileIcon className="size-4" />
            </IconButton>
            <IconButton label="Nueva carpeta" onClick={() => ui.createItem("folder")}>
              <FolderIcon className="size-4" />
            </IconButton>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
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
              <p className="font-display text-[17px] leading-snug text-ink">
                Aún no hay nada.
                <span className="block text-ink/40">Tu primera nota empieza aquí.</span>
              </p>
              <Button className="mt-4 hidden md:inline-flex" size="sm" onClick={() => ui.createItem("document", null)}>
                Crear el primero
              </Button>
            </div>
          ) : null}
          {treeStatus === "ready" && total > 0 ? <FileTree /> : null}
        </div>
        <div className="shrink-0 border-t border-line pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
          <div className="px-3 md:hidden">
            <div className="flex items-center">
              <button
                type="button"
                aria-label="Nuevo documento"
                className="grid size-11 place-items-center rounded-full text-ink hover:bg-ink/[0.06]"
                onClick={() => ui.createItem("document")}
              >
                <FilePlusIcon className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Nueva carpeta"
                className="grid size-11 place-items-center rounded-full text-ink hover:bg-ink/[0.06]"
                onClick={() => ui.createItem("folder")}
              >
                <FolderPlusIcon className="size-5" />
              </button>
            </div>
            <p className="mt-1 rounded-full bg-surface px-4 py-2.5 text-center font-display text-sm text-ink">
              Explorador de archivos
            </p>
          </div>
          <HiddenDocuments />
          <ProfileRow />
        </div>
      </div>
    </aside>
  );
}
