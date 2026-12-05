import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import { useNavigate, useParams } from "react-router-dom";
import { FilePlusIcon } from "@/components/icons/Icons";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useToast } from "@/hooks/useToast";
import { saveNow } from "./autosave";
import { DocumentEditor } from "./DocumentEditor";
import { EditorUiProvider } from "./EditorUi";
import { setEditorErrorReporter, useEditorStore } from "./store";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useEditorUi } from "./useEditorUi";

function DocumentStage() {
  const openTabs = useEditorStore((state) => state.openTabs);
  const activeTabId = useEditorStore((state) => state.activeTabId);
  const ui = useEditorUi();

  return (
    <main className="relative min-h-0 flex-1" data-lenis-prevent>
      {openTabs.map((id) => (
        <DocumentEditor key={id} id={id} active={id === activeTabId} />
      ))}
      {activeTabId ? null : (
        <div className="grid h-full place-items-center px-6 text-center">
          <div>
            <p className="max-w-md text-[17px] leading-relaxed text-ink">
              Abre un documento de la barra lateral o crea uno nuevo
            </p>
            <Button className="mt-5 hidden md:inline-flex" onClick={() => ui.createItem("document")}>
              Nuevo documento
            </Button>
            <button
              type="button"
              aria-label="Nuevo documento"
              className="mt-5 inline-grid size-11 place-items-center rounded-full text-ink hover:bg-line/70 md:hidden"
              onClick={() => ui.createItem("document")}
            >
              <FilePlusIcon className="size-5" />
            </button>
          </div>
        </div>
      )}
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
      <div className="flex h-dvh flex-col overflow-hidden bg-bg text-ink" data-lenis-prevent>
        <TopBar />
        <div className="flex min-h-0 flex-1">
          <Sidebar mobile={mobile} open={sidebarOpen} />
          <DocumentStage />
        </div>
      </div>
    </EditorUiProvider>
  );
}
