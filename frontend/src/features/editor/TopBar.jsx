import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckIcon, EditIcon, MoreHorizontalIcon, SidebarIcon, SidebarLeftIcon } from "@/components/icons/Icons";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { FLOATING } from "@/components/ui/surface";
import { WaveLink } from "@/components/ui/WaveText";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/cn";
import { listMembers } from "@/services";
import { closeTab, saveNow } from "./autosave";
import { getBridge } from "./editor-bridge";
import { modShortcut } from "./platform";
import { ShareDialog } from "./ShareDialog";
import { useEditorStore } from "./store";
import { Tabs } from "./Tabs";
import { useEditorUi } from "./useEditorUi";

function useDocumentMembers(documentId, revision) {
  const [members, setMembers] = useState([]);
  const [tracked, setTracked] = useState("");
  const key = documentId ? `${documentId}:${revision}` : "";
  if (tracked !== key) {
    setTracked(key);
    setMembers([]);
  }

  useEffect(() => {
    if (!documentId) return undefined;
    let live = true;
    listMembers(documentId)
      .then((data) => {
        if (live) setMembers(data.members ?? []);
      })
      .catch(() => {
        if (live) setMembers([]);
      });
    return () => {
      live = false;
    };
  }, [documentId, revision]);

  return members;
}

function useEditorReady(id) {
  const subscribe = useCallback((onChange) => {
    if (!id) return () => {};
    let alive = true;
    let timer = 0;
    const notify = () => {
      if (!alive || !getBridge(id)?.editor) return;
      alive = false;
      window.clearInterval(timer);
      onChange();
    };
    const frame = window.requestAnimationFrame(notify);
    timer = window.setInterval(notify, 150);
    return () => {
      alive = false;
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [id]);
  const read = useCallback(() => Boolean(id && getBridge(id)?.editor), [id]);
  return useSyncExternalStore(subscribe, read, read);
}

function saveLabel(status) {
  if (status === "saving") return "Guardando...";
  if (status === "error") return "Error al guardar";
  if (status === "saved") return "Guardado";
  return "";
}

function revealDocument(id) {
  const tree = useEditorStore.getState().tree;
  const document = tree.documents.find((item) => item.id === id);
  let parent = document?.folderId ?? null;
  const seen = new Set();
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    useEditorStore.getState().revealFolder(parent);
    parent = useEditorStore.getState().tree.folders.find((folder) => folder.id === parent)?.parentId ?? null;
  }
}

const noPresence = [];

// Las demás personas del documento; tú ya estás en el avatar de la cuenta, a la derecha.
function DocumentPeople({ documentId, members: allMembers, selfId }) {
  const online = useEditorStore((state) => state.presence[documentId] ?? noPresence);
  const members = allMembers.filter((member) => member.user.id !== selfId);
  if (!members.length) return null;
  const connected = new Set(online);

  return (
    // Avatares superpuestos como en la landing: quien está en el documento lleva un punto verde; el resto, atenuado.
    <ul className="hidden shrink-0 items-center -space-x-1.5 md:flex" aria-label="Personas con acceso">
      {members.map((member) => {
        const active = connected.has(member.user.id);
        const initial = (member.user.name || "?").trim().charAt(0).toUpperCase() || "?";
        return (
          <li key={member.user.id} className="relative">
            <span
              title={active ? `${member.user.name} está en el documento` : member.user.name}
              className={cn(
                "grid size-7 place-items-center rounded-full bg-bg font-sans text-xs ring-2 ring-surface",
                active ? "text-ink" : "text-ink/40",
              )}
            >
              {initial}
            </span>
            {active ? (
              <span aria-hidden="true" className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-success ring-2 ring-surface" />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function SaveStatus({ status, onRetry }) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-muted">
        Guardando...
        <Loader label="Guardando" />
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-danger">
        Error al guardar
        <Button variant="ghost" size="sm" className="h-7 px-3" onClick={onRetry}>
          Reintentar
        </Button>
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted">
        <CheckIcon className="size-3.5" />
        Guardado
      </span>
    );
  }
  return null;
}

const moreItemClass = "flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm text-ink hover:bg-ink/[0.06]";
const accountItemClass = "flex h-9 w-full items-center rounded-md px-3 text-left text-sm text-ink hover:bg-ink/[0.06]";

export function TopBar() {
  const sidebarOpen = useEditorStore((state) => state.sidebarOpen);
  const activeTabId = useEditorStore((state) => state.activeTabId);
  const activeDocument = useEditorStore((state) => {
    if (!state.activeTabId || state.activeTabId.startsWith("tmp:")) return null;
    return state.tree.documents.find((document) => document.id === state.activeTabId) ?? null;
  });
  const status = useEditorStore((state) => (activeTabId ? state.saveStatus[activeTabId] : undefined));
  const presenceIds = useEditorStore((state) =>
    activeDocument ? state.presence[activeDocument.id] : undefined,
  );
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const ui = useEditorUi();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [peopleRevision, setPeopleRevision] = useState(0);
  const shareId = activeDocument?.id ?? null;
  const [trackedShareId, setTrackedShareId] = useState(shareId);
  if (shareId !== trackedShareId) {
    setTrackedShareId(shareId);
    setShareOpen(false);
  }
  const members = useDocumentMembers(shareId, peopleRevision);
  const editorReady = useEditorReady(activeTabId);
  const menuRef = useRef(null);
  const moreRef = useRef(null);
  const initial = (user?.name || "N").trim().charAt(0).toUpperCase() || "N";
  const sidebarLabel = sidebarOpen ? "Ocultar la barra lateral" : "Mostrar la barra lateral";
  const label = saveLabel(status);
  const connected = new Set(presenceIds ?? []);
  const canRename = Boolean(activeDocument && activeDocument.role !== "editor");

  useEffect(() => {
    if (!menuOpen && !moreOpen) return undefined;
    function onPointer(event) {
      if (menuOpen && !menuRef.current?.contains(event.target)) setMenuOpen(false);
      if (moreOpen && !moreRef.current?.contains(event.target)) setMoreOpen(false);
    }
    function onKey(event) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      setMoreOpen(false);
    }
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, moreOpen]);

  function focusEditor() {
    const editor = activeTabId ? getBridge(activeTabId)?.editor : null;
    editor?.commands?.focus?.();
  }

  function renameDocument() {
    if (!activeDocument || activeDocument.role === "editor") return;
    setMoreOpen(false);
    revealDocument(activeDocument.id);
    ui.setRename({ type: "document", id: activeDocument.id });
    useEditorStore.getState().setSidebarOpen(true);
  }

  async function signOut(close) {
    close();
    await logout();
    navigate("/");
  }

  return (
    <header className="relative z-10 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-bg px-1 md:h-12 md:border-0 md:bg-transparent md:pr-5 md:pl-2">
      <button
        type="button"
        aria-label={sidebarLabel}
        aria-pressed={sidebarOpen}
        aria-keyshortcuts={modShortcut("\\")}
        title={sidebarLabel}
        className="grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-ink/[0.06] md:hidden"
        onClick={() => useEditorStore.getState().toggleSidebar()}
      >
        <SidebarLeftIcon className="size-5" />
      </button>
      {/* En escritorio, el bloque de la izquierda mide lo mismo que la barra lateral abierta: así las pestañas
          empiezan justo encima de la hoja del documento. */}
      <div
        className={cn(
          "hidden shrink-0 items-center gap-1 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:flex",
          sidebarOpen ? "w-[252px]" : "w-[104px]",
        )}
      >
        <button
          type="button"
          aria-label={sidebarLabel}
          aria-pressed={sidebarOpen}
          aria-keyshortcuts={modShortcut("\\")}
          title={sidebarLabel}
          className="grid size-8 shrink-0 place-items-center rounded-full text-ink/70 transition-colors duration-150 hover:bg-ink/[0.06] hover:text-ink"
          onClick={() => useEditorStore.getState().toggleSidebar()}
        >
          <SidebarIcon className="size-4" />
        </button>
        <WaveLink text="noter" to="/" className="px-1.5 font-display text-[19px] tracking-tight text-ink" />
      </div>
      <Tabs />
      <div className="sr-only md:hidden" aria-live="polite">
        {label}
      </div>
      {/* Bloque de la derecha en escritorio: Guardado, personas, Compartir y cuenta con la misma separación
          entre sí, y todos centrados en vertical con el botón. */}
      <div className="hidden shrink-0 items-center gap-4 md:flex">
      <div className="flex h-8 shrink-0 items-center" aria-live="polite">
        <SaveStatus status={status} onRetry={() => activeTabId && saveNow(activeTabId)} />
      </div>
      {activeDocument ? <DocumentPeople documentId={activeDocument.id} members={members} selfId={user?.id} /> : null}
      {activeDocument ? (
        <Button
          size="sm"
          className="hidden h-8 shrink-0 px-4 md:inline-flex"
          aria-haspopup="dialog"
          onClick={() => setShareOpen(true)}
        >
          Compartir
        </Button>
      ) : null}
      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          aria-label="Cuenta"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="grid size-8 place-items-center rounded-full bg-ink font-sans text-sm text-white transition-opacity duration-150 hover:opacity-85"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {initial}
        </button>
        {menuOpen ? (
          <div role="menu" aria-label="Cuenta" className={cn("noter-pop absolute top-10 right-0 z-30 w-52 origin-top-right rounded-[14px] p-1.5", FLOATING)}>
            <div className="px-3 pt-1.5 pb-2">
              <p className="truncate text-sm text-ink">{user?.name}</p>
              {user?.username ? <p className="truncate text-sm text-muted">@{user.username}</p> : null}
            </div>
            <div className="mx-1.5 mb-1 h-px bg-line" />
            <Link
              to="/settings"
              role="menuitem"
              className={accountItemClass}
              onClick={() => setMenuOpen(false)}
            >
              Ajustes
            </Link>
            <button
              type="button"
              role="menuitem"
              className={accountItemClass}
              onClick={() => signOut(() => setMenuOpen(false))}
            >
              Cerrar sesión
            </button>
          </div>
        ) : null}
      </div>
      </div>
      <div className="ml-auto flex shrink-0 items-center md:hidden">
        <button
          type="button"
          aria-label="Editar"
          disabled={!editorReady}
          className="grid size-11 place-items-center rounded-full text-ink hover:bg-ink/[0.06] disabled:opacity-40"
          onClick={focusEditor}
        >
          <EditIcon className="size-5" />
        </button>
        <div ref={moreRef} className="relative">
          <button
            type="button"
            aria-label="Más acciones"
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            className="grid size-11 place-items-center rounded-full text-ink hover:bg-ink/[0.06]"
            onClick={() => setMoreOpen((open) => !open)}
          >
            <MoreHorizontalIcon className="size-5" />
          </button>
          {moreOpen ? (
            <div
              role="menu"
              aria-label="Más acciones"
              className={cn("noter-pop absolute top-12 right-0 z-30 max-h-[70dvh] w-64 origin-top-right overflow-y-auto rounded-[18px] p-1.5", FLOATING)}
            >
              {label ? (
                <p className={cn("flex min-h-11 items-center px-3 text-sm", status === "error" ? "text-danger" : "text-muted")}>
                  {label}
                </p>
              ) : null}
              {status === "error" ? (
                <button
                  type="button"
                  role="menuitem"
                  className={moreItemClass}
                  onClick={() => activeTabId && saveNow(activeTabId)}
                >
                  Reintentar
                </button>
              ) : null}
              {members.length ? (
                <ul aria-label="Personas con acceso" className="border-t border-line">
                  {members.map((member) => {
                    const online = connected.has(member.user.id);
                    return (
                      <li
                        key={member.user.id}
                        title={online ? `${member.user.name} está en el documento` : member.user.name}
                        className="flex min-h-11 items-center gap-2 px-3 text-sm text-ink"
                      >
                        {online ? <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" /> : null}
                        <span className="min-w-0 flex-1 truncate">{member.user.name}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {activeDocument ? (
                <button
                  type="button"
                  role="menuitem"
                  className={cn(moreItemClass, "border-t border-line")}
                  aria-haspopup="dialog"
                  onClick={() => {
                    setMoreOpen(false);
                    setShareOpen(true);
                  }}
                >
                  Compartir
                </button>
              ) : null}
              {canRename ? (
                <button type="button" role="menuitem" className={moreItemClass} onClick={renameDocument}>
                  Renombrar
                </button>
              ) : null}
              {activeTabId ? (
                <button
                  type="button"
                  role="menuitem"
                  className={moreItemClass}
                  onClick={() => {
                    setMoreOpen(false);
                    closeTab(activeTabId);
                  }}
                >
                  Cerrar
                </button>
              ) : null}
              <Link
                to="/settings"
                role="menuitem"
                className={cn(moreItemClass, "border-t border-line")}
                onClick={() => setMoreOpen(false)}
              >
                Ajustes
              </Link>
              <button type="button" role="menuitem" className={moreItemClass} onClick={() => signOut(() => setMoreOpen(false))}>
                Cerrar sesión
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {activeDocument ? (
        <ShareDialog
          open={shareOpen}
          documentId={activeDocument.id}
          title={activeDocument.title}
          canManage={activeDocument.role !== "editor"}
          onClose={() => setShareOpen(false)}
          onUpdated={() => setPeopleRevision((value) => value + 1)}
        />
      ) : null}
    </header>
  );
}
