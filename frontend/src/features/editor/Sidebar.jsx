import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronIcon, SettingsIcon } from "@/components/icons/Icons";
import {
  DownloadIcon,
  FilePlusIcon,
  FileSearchIcon,
  FolderPlusIcon,
} from "@/components/icons/editor/EditorIcons";
import { withPxiClick } from "@/components/icons/animated/pxiPlay";
import { useContextMenu } from "@/components/context-menu/useContextMenu";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { downloadAllMarkdownZip } from "./export-markdown";
import { cn } from "@/lib/cn";
import { searchDocuments } from "@/services";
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
      onClick={withPxiClick(onClick)}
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

function NoteSearch({ query, onQueryChange }) {
  return (
    <div
      className="pxi-search-host relative shrink-0 px-3 pt-2 pb-1 md:pt-1"
      data-pxi
      onPointerDown={withPxiClick()}
    >
      <FileSearchIcon className="pointer-events-none absolute top-1/2 left-6 size-3.5 -translate-y-1/2 text-muted md:top-[calc(50%-2px)]" />
      <input
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Buscar en las notas"
        aria-label="Buscar en las notas"
        autoComplete="off"
        className="h-8 w-full rounded-md border border-line bg-bg pr-3 pl-8 text-sm text-ink outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      />
    </div>
  );
}

function SearchResults({ query }) {
  const ui = useEditorUi();
  const [payload, setPayload] = useState({ query: "", status: "idle", results: [] });
  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 2) return undefined;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      searchDocuments(trimmed)
        .then((hits) => {
          if (cancelled) return;
          setPayload({
            query: trimmed,
            status: "ready",
            results: Array.isArray(hits) ? hits : [],
          });
        })
        .catch(() => {
          if (cancelled) return;
          setPayload({ query: trimmed, status: "error", results: [] });
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmed]);

  if (trimmed.length < 2) {
    return <p className="px-4 py-3 text-sm text-muted">Escribe al menos 2 caracteres.</p>;
  }
  if (payload.query !== trimmed || payload.status === "idle") {
    return <p className="px-4 py-3 text-sm text-muted">Buscando…</p>;
  }
  if (payload.status === "error") {
    return <p className="px-4 py-3 text-sm text-muted">No se ha podido buscar.</p>;
  }
  if (payload.results.length === 0) {
    return <p className="px-4 py-3 text-sm text-muted">No hay coincidencias.</p>;
  }

  const results = payload.results;

  return (
    <ul className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto px-2 py-1" aria-label="Resultados de búsqueda">
      {results.map((result) => (
        <li key={result.id}>
          <button
            type="button"
            className="flex w-full flex-col items-start rounded-sm px-2 py-1.5 text-left hover:bg-ink/[0.04]"
            onClick={() => ui.openDocument(result.id)}
          >
            <span className="w-full truncate text-sm text-ink">{result.title || "Sin título"}</span>
            {result.preview ? (
              <span className="mt-0.5 w-full truncate text-xs text-muted">{result.preview}</span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

function ProfileRow() {
  const { user } = useAuth();

  return (
    <div className="flex items-center gap-2 px-3 py-2">
      {/* Blanco sobre el gris de escritorio; en móvil la barra es blanca y el avatar va en gris. */}
      <UserAvatar name={user?.name} src={user?.avatarUrl} size={32} className="shadow-[inset_0_0_0_1px_rgba(5,5,5,0.1)] max-md:bg-surface" />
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
  const push = useToast();
  const [exportingAll, setExportingAll] = useState(false);
  const treeStatus = useEditorStore((state) => state.treeStatus);
  const total = useEditorStore(
    (state) => state.tree.folders.length + state.tree.documents.length,
  );
  const ui = useEditorUi();
  const { open: openMenu } = useContextMenu();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;

  async function exportAll() {
    if (exportingAll) return;
    setExportingAll(true);
    try {
      await downloadAllMarkdownZip();
    } catch (error) {
      push({
        message: error?.message ?? "No se ha podido exportar las notas.",
        variant: "error",
      });
    } finally {
      setExportingAll(false);
    }
  }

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
              <FilePlusIcon className="size-4" />
            </IconButton>
            <IconButton label="Nueva carpeta" onClick={() => ui.createItem("folder")}>
              <FolderPlusIcon className="size-4" />
            </IconButton>
            <IconButton
              label="Exportar todas las notas"
              onClick={exportAll}
            >
              <DownloadIcon className={cn("size-4", exportingAll && "opacity-40")} />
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
          {treeStatus === "ready" && total > 0 ? (
            <>
              <NoteSearch query={query} onQueryChange={setQuery} />
              {searching ? <SearchResults query={query} /> : <FileTree />}
            </>
          ) : null}
        </div>
        <div className="shrink-0 border-t border-line pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
          <div className="px-3 md:hidden">
            <div className="flex items-center">
              <button
                type="button"
                aria-label="Nuevo documento"
                className="grid size-11 place-items-center rounded-full text-ink hover:bg-ink/[0.06]"
                onClick={withPxiClick(() => ui.createItem("document"))}
              >
                <FilePlusIcon className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Nueva carpeta"
                className="grid size-11 place-items-center rounded-full text-ink hover:bg-ink/[0.06]"
                onClick={withPxiClick(() => ui.createItem("folder"))}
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
