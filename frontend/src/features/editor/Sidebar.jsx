import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileIcon, FilePlusIcon, FolderIcon, FolderPlusIcon, SettingsIcon } from "@/components/icons/Icons";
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
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { open: openMenu } = useContextMenu();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  if (!open && menuOpen) setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onPointer(event) {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  if (mobile && !open) return null;

  return (
    <aside
      inert={!open ? true : undefined}
      aria-hidden={!open ? true : undefined}
      aria-label={mobile ? "Explorador de archivos" : undefined}
      className={cn(
        "editor-motion flex shrink-0 flex-col bg-bg",
        mobile
          ? "fixed inset-0 z-50 w-full"
          : cn(
              "relative z-40 h-full overflow-hidden border-r border-line transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              open ? "w-[260px]" : "w-0 border-transparent",
            ),
      )}
    >
      <div className={cn("flex h-full min-h-0 flex-col", mobile ? "w-full" : "w-[260px]")}>
        <div className="hidden h-11 shrink-0 items-center justify-between border-b border-line px-2 md:flex">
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
              <p className="text-sm text-ink">Todavía no tienes documentos</p>
              <Button className="mt-3 hidden md:inline-flex" size="sm" onClick={() => ui.createItem("document", null)}>
                Crear el primero
              </Button>
            </div>
          ) : null}
          {treeStatus === "ready" && total > 0 ? <FileTree /> : null}
        </div>
        <div className="shrink-0 border-t border-line px-3 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:hidden">
          <div className="flex items-center">
            <button
              type="button"
              aria-label="Nuevo documento"
              className="grid size-11 place-items-center rounded-sm text-ink hover:bg-line/70"
              onClick={() => ui.createItem("document")}
            >
              <FilePlusIcon className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Nueva carpeta"
              className="grid size-11 place-items-center rounded-sm text-ink hover:bg-line/70"
              onClick={() => ui.createItem("folder")}
            >
              <FolderPlusIcon className="size-5" />
            </button>
          </div>
          <p className="mt-1 rounded-full bg-surface px-4 py-2.5 text-center font-display text-sm text-ink">
            Explorador de archivos
          </p>
          <div className="mt-2 flex items-center gap-2 pl-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-muted">{user?.name}</p>
              <p className="truncate text-sm text-muted">{user?.username ? `@${user.username}` : ""}</p>
            </div>
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                aria-label="Cuenta"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="grid size-11 place-items-center rounded-sm text-ink hover:bg-line/70"
                onClick={() => setMenuOpen((value) => !value)}
              >
                <SettingsIcon className="size-5" />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  aria-label="Cuenta"
                  className="absolute right-0 bottom-12 z-30 w-44 rounded-lg border border-line bg-bg p-1 shadow-lg"
                >
                  <Link
                    to="/settings"
                    role="menuitem"
                    className="flex min-h-11 items-center rounded-sm px-3 text-sm hover:bg-line/70"
                    onClick={() => setMenuOpen(false)}
                  >
                    Ajustes
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 w-full items-center rounded-sm px-3 text-left text-sm hover:bg-line/70"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      navigate("/");
                    }}
                  >
                    Cerrar sesión
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
