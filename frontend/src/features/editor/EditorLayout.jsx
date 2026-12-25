import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import { useNavigate, useParams } from "react-router-dom";
import { FilePlusIcon } from "@/components/icons/editor/EditorIcons";
import { withPxiClick } from "@/components/icons/animated/pxiPlay";
import { Button } from "@/components/ui/Button";
import { Keycap } from "@/components/ui/Keycap";
import { SHEET } from "@/components/ui/surface";
import { useAuth } from "@/hooks/useAuth";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/cn";
import { saveNow } from "./autosave";
import { DocumentEditor } from "./DocumentEditor";
import { EditorUiProvider } from "./EditorUi";
import { modShortcut } from "./platform";
import { setEditorErrorReporter, useEditorStore } from "./store";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useEditorUi } from "./useEditorUi";

// Pantalla sin documento abierto: título de dos tonos como las secciones de la landing y los atajos
// principales dibujados como teclas.
function EmptyStage() {
  const ui = useEditorUi();
  return (
    <div className="grid h-full place-items-center px-6 text-center">
      <div className="flex flex-col items-center">
        <p className="max-w-md font-display text-[1.75rem] leading-tight tracking-[-0.02em] text-balance text-ink md:text-[2.25rem]">
          Ningún documento abierto.
          <span className="block text-ink/40">Elige uno o empieza otro.</span>
        </p>
        <Button className="mt-8 hidden md:inline-flex" onClick={() => ui.createItem("document")}>
          Nuevo documento
        </Button>
        <ul className="mt-10 hidden flex-col items-center gap-3 text-sm text-muted md:flex">
          <li className="flex items-center gap-2">
            <Keycap shortcut={modShortcut("\\")} /> muestra u oculta la barra lateral
          </li>
          <li className="flex items-center gap-2">
            <Keycap shortcut="/" /> dentro de un documento, abre los comandos
          </li>
        </ul>
        <button
          type="button"
          aria-label="Nuevo documento"
          className="mt-6 inline-grid size-11 place-items-center rounded-full text-ink hover:bg-ink/[0.06] md:hidden"
          onClick={withPxiClick(() => ui.createItem("document"))}
        >
          <FilePlusIcon className="size-5" />
        </button>
      </div>
    </div>
  );
}

// En escritorio el documento es una hoja blanca redondeada sobre el fondo gris del editor, como la tarjeta
// del hero de la landing. En móvil ocupa toda la pantalla.
function DocumentStage() {
  const openTabs = useEditorStore((state) => state.openTabs);
  const activeTabId = useEditorStore((state) => state.activeTabId);
  const sidebarOpen = useEditorStore((state) => state.sidebarOpen);

  return (
    <main
      className={cn(
        "relative min-h-0 flex-1 bg-bg md:mr-2 md:mb-2 md:overflow-hidden md:rounded-lg md:transition-[margin] md:duration-300 motion-reduce:transition-none",
        SHEET,
        "max-md:shadow-none",
        !sidebarOpen && "md:ml-2",
      )}
      data-lenis-prevent
    >
      {openTabs.map((id) => (
        <DocumentEditor key={id} id={id} active={id === activeTabId} />
      ))}
      {activeTabId ? null : <EmptyStage />}
    </main>
  );
}

export function EditorLayout() {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const push = useToast();
  const lenis = useLenis();
  const mobile = useMediaQuery("(max-width: 767px)");
  const sidebarOpen = useEditorStore((state) => state.sidebarOpen);
  const treeStatus = useEditorStore((state) => state.treeStatus);
  const activeTabId = useEditorStore((state) => state.activeTabId);
  const documentIdRef = useRef(documentId);
  const boot = useRef(0);
  const applied = useRef(false);

  useEffect(() => {
    documentIdRef.current = documentId;
  }, [documentId]);

  useEffect(() => {
    setEditorErrorReporter(push);
    return () => setEditorErrorReporter(() => {});
  }, [push]);

  useEffect(() => {
    lenis?.stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      lenis?.start();
    };
  }, [lenis]);

  useEffect(() => {
    const id = ++boot.current;
    applied.current = false;
    useEditorStore.getState().init(user.id);
    useEditorStore.getState().loadTree().then(() => {
      if (boot.current !== id) return;
      applied.current = true;
      const requested = documentIdRef.current;
      if (requested) {
        const opened = useEditorStore.getState().openDocument(requested);
        if (!opened) {
          const fallback = useEditorStore.getState().activeTabId;
          navigate(fallback ? `/editor/${fallback}` : "/editor", { replace: true });
        }
        return;
      }
      const active = useEditorStore.getState().activeTabId;
      if (active) navigate(`/editor/${active}`, { replace: true });
    });
    return () => {
      boot.current += 1;
    };
  }, [navigate, user.id]);

  useEffect(() => {
    if (!mobile) return;
    const state = useEditorStore.getState();
    if (state.activeTabId && state.sidebarOpen) state.setSidebarOpen(false);
  }, [mobile]);

  useEffect(() => {
    if (!applied.current || treeStatus !== "ready") return;
    const path = activeTabId ? `/editor/${activeTabId}` : "/editor";
    const current = documentId ? `/editor/${documentId}` : "/editor";
    if (path !== current) navigate(path, { replace: true });
  }, [activeTabId, documentId, navigate, treeStatus]);

  useEffect(() => {
    function onKey(event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        const id = useEditorStore.getState().activeTabId;
        if (id) saveNow(id);
      } else if (event.key === "\\" || event.code === "Backslash") {
        event.preventDefault();
        useEditorStore.getState().toggleSidebar();
      }
    }
    function onBeforeUnload(event) {
      const pending = Object.values(useEditorStore.getState().saveStatus).some(
        (status) => status === "dirty" || status === "saving" || status === "error",
      );
      if (!pending) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  return (
    <EditorUiProvider>
      <div className="flex h-dvh flex-col overflow-hidden bg-bg text-ink md:bg-surface" data-lenis-prevent>
        <TopBar />
        <div className="flex min-h-0 flex-1">
          <Sidebar mobile={mobile} open={sidebarOpen} />
          <DocumentStage />
        </div>
      </div>
    </EditorUiProvider>
  );
}
