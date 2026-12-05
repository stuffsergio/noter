import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SidebarIcon } from "@/components/icons/Icons";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/cn";
import { listMembers } from "@/services";
import { saveNow } from "./autosave";
import { modShortcut } from "./platform";
import { ShareDialog } from "./ShareDialog";
import { useEditorStore } from "./store";
import { Tabs } from "./Tabs";

function DocumentPeople({ documentId, revision }) {
  const online = useEditorStore((state) => state.presence[documentId] ?? []);
  const [members, setMembers] = useState([]);

  useEffect(() => {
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

  if (!members.length) return null;
  const connected = new Set(online);

  return (
    <ul className="flex shrink-0 items-center gap-1" aria-label="Personas con acceso">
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

export function TopBar() {
  const sidebarOpen = useEditorStore((state) => state.sidebarOpen);
  const activeTabId = useEditorStore((state) => state.activeTabId);
  const activeDocument = useEditorStore((state) => {
    if (!state.activeTabId || state.activeTabId.startsWith("tmp:")) return null;
    return state.tree.documents.find((document) => document.id === state.activeTabId) ?? null;
  });
  const status = useEditorStore((state) => (activeTabId ? state.saveStatus[activeTabId] : undefined));
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [peopleRevision, setPeopleRevision] = useState(0);
  const shareId = activeDocument?.id ?? null;
  const [trackedShareId, setTrackedShareId] = useState(shareId);
  if (shareId !== trackedShareId) {
    setTrackedShareId(shareId);
    setShareOpen(false);
  }
  const menuRef = useRef(null);
  const initial = (user?.name || "N").trim().charAt(0).toUpperCase() || "N";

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

  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-surface px-2">
      <button
        type="button"
        aria-label={sidebarOpen ? "Ocultar la barra lateral" : "Mostrar la barra lateral"}
        aria-pressed={sidebarOpen}
        aria-keyshortcuts={modShortcut("\\")}
        title={sidebarOpen ? "Ocultar la barra lateral" : "Mostrar la barra lateral"}
        className="grid size-8 shrink-0 place-items-center rounded-sm text-ink hover:bg-line/70"
        onClick={() => useEditorStore.getState().toggleSidebar()}
      >
        <SidebarIcon className="size-4" />
      </button>
      <Tabs />
      <div className="hidden shrink-0 sm:block" aria-live="polite">
        <SaveStatus status={status} onRetry={() => activeTabId && saveNow(activeTabId)} />
      </div>
      {activeDocument ? (
        <DocumentPeople documentId={activeDocument.id} revision={peopleRevision} />
      ) : null}
      {activeDocument ? (
        <Button variant="ghost" size="sm" className="shrink-0" aria-haspopup="dialog" onClick={() => setShareOpen(true)}>
          Compartir
        </Button>
      ) : null}
      <div ref={menuRef} className="relative shrink-0">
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
              className={cn("flex h-8 w-full items-center rounded-sm px-2 text-left text-sm hover:bg-line/70")}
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
