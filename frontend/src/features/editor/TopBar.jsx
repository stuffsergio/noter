import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EditIcon, MoreHorizontalIcon, SidebarIcon, SidebarLeftIcon } from "@/components/icons/Icons";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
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

function DocumentPeople({ documentId, members }) {
  const online = useEditorStore((state) => state.presence[documentId] ?? noPresence);
  if (!members.length) return null;
  const connected = new Set(online);

  return (
    <ul className="hidden shrink-0 items-center gap-1 md:flex" aria-label="Personas con acceso">
      {members.map((member) => {
        const active = connected.has(member.user.id);
        const initial = (member.user.name || "?").trim().charAt(0).toUpperCase() || "?";
        return (
          <li key={member.user.id}>
            <span
              title={active ? `${member.user.name} está en el documento` : member.user.name}
              className={cn(
                "grid size-7 place-items-center rounded-full bg-bg font-display text-xs text-ink",
                active ? "border-2 border-success" : "border-2 border-line",
              )}
            >
              {initial}
            </span>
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
    return <span className="text-sm text-muted">Guardado</span>;
  }
  return null;
}

const moreItemClass = "flex min-h-11 w-full items-center rounded-sm px-3 text-left text-sm text-ink hover:bg-line/70";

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
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-bg px-1 md:h-11 md:bg-surface md:px-2">
      <button
        type="button"
        aria-label={sidebarLabel}
        aria-pressed={sidebarOpen}
        aria-keyshortcuts={modShortcut("\\")}
        title={sidebarLabel}
        className="grid size-11 shrink-0 place-items-center rounded-sm text-ink hover:bg-line/70 md:hidden"
        onClick={() => useEditorStore.getState().toggleSidebar()}
      >
        <SidebarLeftIcon className="size-5" />
      </button>
      <button
        type="button"
        aria-label={sidebarLabel}
        aria-pressed={sidebarOpen}
        aria-keyshortcuts={modShortcut("\\")}
        title={sidebarLabel}
        className="hidden size-8 shrink-0 place-items-center rounded-sm text-ink hover:bg-line/70 md:grid"
        onClick={() => useEditorStore.getState().toggleSidebar()}
      >
        <SidebarIcon className="size-4" />
      </button>
      <Tabs />
      <div className="hidden shrink-0 md:block" aria-live="polite">
        <SaveStatus status={status} onRetry={() => activeTabId && saveNow(activeTabId)} />
      </div>
      <div className="sr-only md:hidden" aria-live="polite">
        {label}
      </div>
      {activeDocument ? <DocumentPeople documentId={activeDocument.id} members={members} /> : null}
      {activeDocument ? (
        <Button
          variant="ghost"
          size="sm"
          className="hidden shrink-0 md:inline-flex"
          aria-haspopup="dialog"
          onClick={() => setShareOpen(true)}
        >
          Compartir
        </Button>
      ) : null}
      <div ref={menuRef} className="relative hidden shrink-0 md:block">
        <button
          type="button"
          aria-label="Cuenta"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="grid size-8 place-items-center rounded-full bg-accent font-display text-sm text-white"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {initial}
        </button>
        {menuOpen ? (
          <div role="menu" aria-label="Cuenta" className="absolute top-10 right-0 z-30 w-44 rounded-lg border border-line bg-bg p-1 shadow-lg">
            <Link
              to="/settings"
              role="menuitem"
              className="flex h-8 items-center rounded-sm px-2 text-sm hover:bg-line/70"
              onClick={() => setMenuOpen(false)}
            >
              Ajustes
            </Link>
            <button
              type="button"
              role="menuitem"
              className="flex h-8 w-full items-center rounded-sm px-2 text-left text-sm hover:bg-line/70"
              onClick={() => signOut(() => setMenuOpen(false))}
            >
              Cerrar sesión
            </button>
          </div>
        ) : null}
      </div>
      <div className="ml-auto flex shrink-0 items-center md:hidden">
        <button
          type="button"
          aria-label="Editar"
          disabled={!editorReady}
          className="grid size-11 place-items-center rounded-sm text-ink hover:bg-line/70 disabled:opacity-40"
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
            className="grid size-11 place-items-center rounded-sm text-ink hover:bg-line/70"
            onClick={() => setMoreOpen((open) => !open)}
          >
            <MoreHorizontalIcon className="size-5" />
          </button>
          {moreOpen ? (
            <div
              role="menu"
              aria-label="Más acciones"
              className="absolute top-12 right-0 z-30 max-h-[70dvh] w-64 overflow-y-auto rounded-lg border border-line bg-bg p-1 shadow-lg"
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
