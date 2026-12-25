import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MoreHorizontalIcon, SidebarIcon, SidebarLeftIcon, UsersIcon } from "@/components/icons/Icons";
import { CheckIcon, DownloadIcon, EditIcon, LockIcon } from "@/components/icons/editor/EditorIcons";
import { withPxiClick } from "@/components/icons/animated/pxiPlay";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { FLOATING } from "@/components/ui/surface";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { AvatarStack } from "@/components/uibrik/avatar-stack/AvatarStack";
import { WaveLink } from "@/components/ui/WaveText";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/cn";
import { listMembers } from "@/services";
import { useToast } from "@/hooks/useToast";
import { closeTab, saveNow } from "./autosave";
import { downloadDocumentMarkdown } from "./export-markdown";
import { getBridge } from "./editor-bridge";
import { modShortcut } from "./platform";
import { canEditRole, isOwnerRole, roleLabel } from "./access";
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
// Avatares blancos con un hilo de contorno, para que se distingan también dentro de la tarjeta blanca.
const AVATAR_EDGE = "bg-bg shadow-[inset_0_0_0_1px_rgba(5,5,5,0.1)]";

// Las demás personas del documento; tú ya estás en el avatar de la cuenta, a la derecha.
function DocumentPeople({ documentId, members: allMembers, selfId }) {
  const online = useEditorStore((state) => state.presence[documentId] ?? noPresence);
  const members = allMembers.filter((member) => member.user.id !== selfId);
  if (!members.length) return null;
  const connected = new Set(online);
  const people = members.map((member) => {
    const active = connected.has(member.user.id);
    return {
      id: member.user.id,
      name: member.user.name || "?",
      src: member.user.avatarUrl || undefined,
      online: active,
      role: active ? "En el documento" : roleLabel(member.role),
    };
  });

  // El mismo grupo de avatares que la landing: se abren un poco al pasar el ratón y, al pulsarlos, se
  // convierten en una tarjeta con los nombres. Quien está en el documento lleva un punto verde.
  return (
    <AvatarStack
      people={people}
      size={28}
      overlap={8}
      label={`${people.length} ${people.length === 1 ? "persona" : "personas"} con acceso`}
      avatarClassName={AVATAR_EDGE}
      className="z-30 hidden shrink-0 md:inline-block"
    />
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
      <span className="inline-flex items-center gap-1.5 text-sm text-muted" data-pxi>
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
  const [exporting, setExporting] = useState(false);
  const push = useToast();
  const [peopleRevision, setPeopleRevision] = useState(0);
  const shareId = activeDocument?.id ?? null;
  const [trackedShareId, setTrackedShareId] = useState(shareId);
  if (shareId !== trackedShareId) {
    setTrackedShareId(shareId);
    setShareOpen(false);
  }
  const members = useDocumentMembers(shareId, peopleRevision);
  // Compartido = alguien más que tú tiene acceso (dueño o editor).
  const shared = members.some((member) => member.user.id !== user?.id);
  const editorReady = useEditorReady(activeTabId);
  const menuRef = useRef(null);
  const moreRef = useRef(null);
  const sidebarLabel = sidebarOpen ? "Ocultar la barra lateral" : "Mostrar la barra lateral";
  const label = saveLabel(status);
  const connected = new Set(presenceIds ?? []);
  const canRename = Boolean(activeDocument && canEditRole(activeDocument.role));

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
    if (!activeDocument) return;
    setMoreOpen(false);
    revealDocument(activeDocument.id);
    ui.setRename({ type: "document", id: activeDocument.id });
    useEditorStore.getState().setSidebarOpen(true);
  }

  async function exportMarkdown(closeMenu = false) {
    if (!activeDocument || exporting) return;
    if (closeMenu) setMoreOpen(false);
    setExporting(true);
    try {
      await downloadDocumentMarkdown(activeDocument.id, activeDocument.title);
    } catch (error) {
      push({
        message:
          error instanceof Error && error.message
            ? error.message
            : "No se ha podido exportar la nota.",
        variant: "error",
      });
    } finally {
      setExporting(false);
    }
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
        <WaveLink text="noter" to="/" className="px-1.5 font-display text-[23px] leading-none tracking-tight text-ink" />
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
          variant="secondary"
          className="hidden h-8 shrink-0 gap-1.5 pr-3 pl-3 md:inline-flex"
          disabled={exporting}
          title="Descargar esta nota en Markdown"
          onClick={withPxiClick(() => exportMarkdown())}
        >
          <DownloadIcon className="size-4" />
          Exportar
        </Button>
      ) : null}
      {activeDocument ? (
        // Candado si solo tienes acceso tú; dos personas si el documento está compartido con alguien más.
        <Button
          size="sm"
          className="hidden h-8 shrink-0 gap-1.5 pr-4 pl-3 md:inline-flex"
          aria-haspopup="dialog"
          title={shared ? "Compartido con otras personas" : "Privado: solo tienes acceso tú"}
          onClick={withPxiClick(() => setShareOpen(true))}
        >
          {shared ? <UsersIcon className="size-4" /> : <LockIcon className="size-4" />}
          Compartir
        </Button>
      ) : null}
      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          aria-label="Cuenta"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          // Mismo avatar que el grupo de personas, con el punto verde si estás en un documento.
          className="grid rounded-full transition-opacity duration-150 hover:opacity-85"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <UserAvatar name={user?.name} src={user?.avatarUrl} online={Boolean(activeDocument)} size={32} className={AVATAR_EDGE} />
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
          onClick={withPxiClick(focusEditor)}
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
              {activeDocument ? (
                <button
                  type="button"
                  role="menuitem"
                  className={moreItemClass}
                  disabled={exporting}
                  onClick={() => exportMarkdown(true)}
                >
                  Exportar Markdown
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
          canManage={isOwnerRole(activeDocument.role)}
          role={activeDocument.role}
          onClose={() => setShareOpen(false)}
          onUpdated={() => setPeopleRevision((value) => value + 1)}
        />
      ) : null}
    </header>
  );
}
