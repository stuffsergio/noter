import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useContextMenu } from "@/components/context-menu/useContextMenu";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import { getDocument } from "@/services";
import { cn } from "@/lib/cn";
import { canEditRole } from "./access";
import { bindEditor, markDirty } from "./autosave";
import { openCollabSession } from "./live";
import { filterSlashCommands, runSlashCommand } from "./commands";
import { asDocumentContent, EMPTY_DOCUMENT, readContent, rememberContent } from "./content-cache";
import {
  dropBridge,
  emitKey,
  emitSlash,
  getBridge,
  isBridgeArmed,
  setBridgeArmed,
  setBridgeEditor,
  setBridgeHandlers,
} from "./editor-bridge";
import { createExtensions } from "./extensions";
import { modShortcut } from "./platform";
import { MobileEditorBars } from "./MobileEditorBars";
import { SlashCommandMenu } from "./SlashCommandMenu";
import { useEditorStore } from "./store";

function DocumentSkeleton({ active }) {
  if (!active) return null;
  return (
    <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-3 px-6 py-16 md:px-12 md:pt-20">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="mt-4 h-4 w-full" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

function selectedText(editor) {
  const { from, to } = editor.state.selection;
  return editor.state.doc.textBetween(from, to, "\n");
}

function normalizeHref(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function PeerNames({ peers }) {
  if (!peers.length) return null;
  return (
    <ul className="mb-4 flex flex-wrap justify-end gap-2" aria-label="También en el documento">
      {peers.map((peer) => (
        <li
          key={`${peer.name}-${peer.color}`}
          className="rounded-full px-2.5 py-1 text-xs text-white"
          style={{ background: peer.color }}
        >
          {peer.name}
        </li>
      ))}
    </ul>
  );
}

function EditorSurface({ id, active, initialContent, hasYjs = false, collab = null, peers = [], readOnly = false }) {
  const push = useToast();
  const mobile = useMediaQuery("(max-width: 767px)");
  const { open } = useContextMenu();
  const scroller = useRef(null);
  const scrollTop = useRef(0);
  const [slash, setSlash] = useState(null);
  const [slashIndex, setSlashIndex] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const linkFormId = `enlace-${id}`;
  const [extensions] = useState(() =>
    createExtensions((payload) => emitSlash(id, payload), collab),
  );
  const [editorProps] = useState(() => ({
    attributes: {
      class: "editor-prose",
      "aria-label": "Documento",
      spellcheck: "true",
    },
    handleKeyDown(_view, event) {
      return emitKey(id, event);
    },
  }));

  const editor = useEditor(
    {
      extensions,
      ...(collab ? {} : { content: initialContent }),
      immediatelyRender: true,
      editable: !readOnly,
      editorProps,
      onUpdate({ transaction }) {
        if (readOnly || !isBridgeArmed(id) || !transaction.docChanged) return;
        if (collab) collab.noteLocalChange();
        else markDirty(id);
      },
    },
    [id],
  );

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  useEffect(() => {
    if (!editor || !collab) return undefined;
    const seed = ({ state } = {}) => {
      if (state === false) return;
      collab.seed(editor, initialContent, hasYjs);
    };
    collab.provider.on("synced", seed);
    if (collab.provider.isSynced) seed({ state: true });
    return () => collab.provider.off("synced", seed);
  }, [collab, editor, hasYjs, initialContent]);

  useEffect(() => {
    if (!editor) return undefined;
    return bindEditor(id, {
      getJSON: () => editor.getJSON(),
      focus: () => editor.commands.focus("end"),
    });
  }, [editor, id]);

  useEffect(() => {
    const current = useEditorStore.getState().saveStatus[id];
    if (!current) useEditorStore.getState().setSaveStatus(id, "saved");
  }, [id]);

  useEffect(() => {
    if (!active || !editor) return;
    const node = document.activeElement;
    if (node instanceof HTMLElement) {
      const tag = node.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    }
    editor.commands.focus();
    if (scroller.current) scroller.current.scrollTop = scrollTop.current;
  }, [active, editor]);

  useEffect(() => {
    setBridgeEditor(id, editor ?? null);
    let slashState = null;
    let index = 0;
    setBridgeHandlers(id, {
      onSlash(payload) {
        if (readOnly) {
          slashState = null;
          setSlash(null);
          return;
        }
        const same =
          (!slashState && !payload) ||
          (slashState &&
            payload &&
            slashState.query === payload.query &&
            slashState.from === payload.from &&
            slashState.to === payload.to &&
            slashState.left === payload.left &&
            slashState.bottom === payload.bottom);
        if (same) return;
        if (!payload || slashState?.query !== payload.query) {
          index = 0;
          setSlashIndex(0);
        }
        slashState = payload;
        setSlash(payload);
      },
      setIndex(next) {
        index = next;
      },
      onKey(event) {
        if (readOnly) return false;
        if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
          event.preventDefault();
          setHref(editor?.getAttributes("link").href || "");
          setLinkOpen(true);
          return true;
        }
        if (!slashState || !editor) return false;
        const commands = filterSlashCommands(slashState.query);
        if (event.key === "ArrowDown") {
          event.preventDefault();
          index = commands.length ? (index + 1) % commands.length : 0;
          setSlashIndex(index);
          return true;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          index = commands.length ? (index - 1 + commands.length) % commands.length : 0;
          setSlashIndex(index);
          return true;
        }
        if (event.key === "Enter" || event.key === "Tab") {
          event.preventDefault();
          const command = commands[index];
          if (command) runSlashCommand(editor, command, slashState);
          return true;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          slashState = null;
          setSlash(null);
          return true;
        }
        return false;
      },
    });
    const frame = requestAnimationFrame(() => setBridgeArmed(id, true));
    return () => {
      cancelAnimationFrame(frame);
      dropBridge(id);
    };
  }, [editor, id, readOnly]);

  function applyLink(value) {
    if (!editor) return;
    const next = normalizeHref(value);
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!next) chain.unsetLink().run();
    else chain.setLink({ href: next }).run();
    setLinkOpen(false);
  }

  function onContextMenu(event) {
    if (!editor || !active) return;
    if (readOnly) {
      event.preventDefault();
      const empty = editor.state.selection.empty;
      open(event, [
        {
          label: "Copiar",
          shortcut: modShortcut("C"),
          disabled: empty,
          onSelect: async () => {
            await navigator.clipboard.writeText(selectedText(editor));
          },
        },
      ]);
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("input, textarea, select")) return;
    const empty = editor.state.selection.empty;
    const mod = (key) => modShortcut(key);
    const chain = () => editor.chain().focus();
    open(event, [
      {
        label: "Cortar",
        shortcut: mod("X"),
        disabled: empty,
        onSelect: async () => {
          const text = selectedText(editor);
          await navigator.clipboard.writeText(text);
          editor.chain().focus().deleteSelection().run();
        },
      },
      {
        label: "Copiar",
        shortcut: mod("C"),
        disabled: empty,
        onSelect: async () => {
          await navigator.clipboard.writeText(selectedText(editor));
        },
      },
      {
        label: "Pegar",
        shortcut: mod("V"),
        onSelect: async () => {
          try {
            const text = await navigator.clipboard.readText();
            editor.chain().focus().command(({ tr }) => {
              tr.insertText(text);
              return true;
            }).run();
          } catch {
            push({
              message: "Tu navegador no permite pegar desde aquí. Usa Ctrl+V.",
              variant: "error",
            });
          }
        },
      },
      { separator: true },
      { label: "Negrita", shortcut: mod("B"), checked: editor.isActive("bold"), onSelect: () => chain().toggleBold().run() },
      { label: "Cursiva", shortcut: mod("I"), checked: editor.isActive("italic"), onSelect: () => chain().toggleItalic().run() },
      { label: "Subrayado", shortcut: mod("U"), checked: editor.isActive("underline"), onSelect: () => chain().toggleUnderline().run() },
      { label: "Tachado", checked: editor.isActive("strike"), onSelect: () => chain().toggleStrike().run() },
      { label: "Código en línea", shortcut: mod("E"), checked: editor.isActive("code"), onSelect: () => chain().toggleCode().run() },
      { separator: true },
      { group: true, label: "Convertir en" },
      {
        label: "Texto",
        checked:
          editor.isActive("paragraph") &&
          !editor.isActive("bulletList") &&
          !editor.isActive("orderedList") &&
          !editor.isActive("taskList") &&
          !editor.isActive("blockquote") &&
          !editor.isActive("codeBlock"),
        onSelect: () => chain().setParagraph().run(),
      },
      { label: "Título 1", checked: editor.isActive("heading", { level: 1 }), onSelect: () => chain().setHeading({ level: 1 }).run() },
      { label: "Título 2", checked: editor.isActive("heading", { level: 2 }), onSelect: () => chain().setHeading({ level: 2 }).run() },
      { label: "Título 3", checked: editor.isActive("heading", { level: 3 }), onSelect: () => chain().setHeading({ level: 3 }).run() },
      { separator: true },
      { group: true, label: "Insertar" },
      { label: "Lista", checked: editor.isActive("bulletList"), onSelect: () => chain().toggleBulletList().run() },
      { label: "Lista numerada", checked: editor.isActive("orderedList"), onSelect: () => chain().toggleOrderedList().run() },
      { label: "Tareas", checked: editor.isActive("taskList"), onSelect: () => chain().toggleTaskList().run() },
      { label: "Cita", checked: editor.isActive("blockquote"), onSelect: () => chain().toggleBlockquote().run() },
      { label: "Bloque de código", checked: editor.isActive("codeBlock"), onSelect: () => chain().toggleCodeBlock().run() },
      { label: "Separador", onSelect: () => chain().setHorizontalRule().run() },
      {
        label: "Enlace",
        shortcut: mod("K"),
        checked: editor.isActive("link"),
        onSelect: () => {
          setHref(editor.getAttributes("link").href || "");
          setLinkOpen(true);
        },
      },
    ]);
  }

  function onClickCapture(event) {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link || !event.currentTarget.contains(link)) return;
    event.preventDefault();
    if (event.metaKey || event.ctrlKey) {
      const url = link.getAttribute("href");
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  const commands = slash ? filterSlashCommands(slash.query) : [];

  return (
    <>
      <div
        ref={scroller}
        inert={!active}
        aria-hidden={active ? undefined : true}
        className={cn(
          "editor-scroll absolute inset-0 overflow-y-auto px-5 pt-6 pb-28 md:px-12 md:pt-10 md:pb-32",
          active ? "z-10" : "pointer-events-none invisible",
        )}
        onScroll={(event) => {
          scrollTop.current = event.currentTarget.scrollTop;
        }}
        onContextMenu={onContextMenu}
        onClickCapture={onClickCapture}
      >
        <div className="mx-auto min-h-full max-w-[44rem]">
          <PeerNames peers={peers} />
          <EditorContent editor={editor} />
        </div>
      </div>
      {active && mobile && editor && !readOnly ? (
        <MobileEditorBars
          editor={editor}
          documentId={id}
          scrollerRef={scroller}
          onOpenLink={() => {
            setHref(editor.getAttributes("link").href || "");
            setLinkOpen(true);
          }}
        />
      ) : null}
      {active && slash && editor && !readOnly ? (
        <SlashCommandMenu
          query={slash.query}
          commands={commands}
          index={Math.min(slashIndex, Math.max(commands.length - 1, 0))}
          left={slash.left}
          bottom={slash.bottom}
          onHover={(index) => {
            getBridge(id)?.setIndex(index);
            setSlashIndex(index);
          }}
          onSelect={(command) => runSlashCommand(editor, command, slash)}
        />
      ) : null}
      <Modal
        open={active && linkOpen}
        title="Enlace"
        onClose={() => setLinkOpen(false)}
        actions={
          <>
            {editor?.isActive("link") ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  editor.chain().focus().extendMarkRange("link").unsetLink().run();
                  setLinkOpen(false);
                }}
              >
                Quitar enlace
              </Button>
            ) : null}
            <Button variant="secondary" size="sm" onClick={() => setLinkOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form={linkFormId} size="sm">
              Guardar
            </Button>
          </>
        }
      >
        <form
          id={linkFormId}
          onSubmit={(event) => {
            event.preventDefault();
            applyLink(href);
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${linkFormId}-input`}>
            Dirección
            <Input
              id={`${linkFormId}-input`}
              value={href}
              placeholder="https://"
              onChange={(event) => setHref(event.target.value)}
              autoFocus
            />
          </label>
        </form>
      </Modal>
    </>
  );
}

export function DocumentEditor({ id, active }) {
  const push = useToast();
  const cached = readContent(id);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState(cached ? "ready" : "loading");
  const [content, setContent] = useState(cached ?? EMPTY_DOCUMENT);
  const [hasYjs, setHasYjs] = useState(false);
  const treeRole = useEditorStore((state) => state.tree.documents.find((document) => document.id === id)?.role);
  const [fetchedRole, setFetchedRole] = useState(null);
  const role = fetchedRole ?? treeRole ?? "owner";
  const readOnly = !canEditRole(role);

  useEffect(() => {
    let live = true;
    getDocument(id)
      .then((data) => {
        if (!live) return;
        const next = asDocumentContent(data.document?.content);
        rememberContent(id, next);
        setContent(next);
        setHasYjs(Boolean(data.document?.hasYjs));
        if (data.document?.role) setFetchedRole(data.document.role);
        setPhase("ready");
      })
      .catch((error) => {
        if (!live) return;
        if (error?.status === 404) {
          push({ message: "No se ha encontrado el documento.", variant: "error" });
          useEditorStore.getState().forgetDocument(id);
          return;
        }
        setPhase("error");
      });
    return () => {
      live = false;
    };
  }, [attempt, id, push]);

  if (phase === "loading") return <DocumentSkeleton active={active} />;
  if (phase === "error") {
    if (!active) return null;
    return (
      <div className="grid h-full place-items-center px-6 text-center">
        <div>
          <p className="text-ink">No se ha podido abrir el documento.</p>
          <Button className="mt-4" size="sm" variant="secondary" onClick={() => {
            setPhase("loading");
            setAttempt((value) => value + 1);
          }}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  if (import.meta.env.VITE_USE_MOCKS === "true") {
    return <EditorSurface key={id} id={id} active={active} initialContent={content} readOnly={readOnly} />;
  }
  return (
    <CollaborativeDocument
      key={id}
      id={id}
      active={active}
      initialContent={content}
      hasYjs={hasYjs}
      readOnly={readOnly}
    />
  );
}

function CollaborativeDocument({ id, active, initialContent, hasYjs, readOnly }) {
  const { user } = useAuth();
  const userId = user?.id;
  const userName = user?.name;
  const [session, setSession] = useState(null);
  const [failed, setFailed] = useState(false);
  const [peers, setPeers] = useState([]);

  useEffect(() => {
    let alive = true;
    const next = openCollabSession({
      id,
      user: { id: userId, name: userName },
      onPhase(nextPhase) {
        if (!alive) return;
        if (nextPhase === "ready") setFailed(false);
        if (nextPhase === "error") setFailed(true);
      },
      onPeers(nextPeers) {
        if (alive) setPeers(nextPeers);
      },
    });
    const show = setTimeout(() => {
      if (alive) setSession(next);
    }, 0);
    const fail = setTimeout(() => {
      if (alive && !next.provider.isSynced) setFailed(true);
    }, 8000);
    return () => {
      alive = false;
      clearTimeout(show);
      clearTimeout(fail);
      next.destroy();
    };
  }, [id, userId, userName]);

  if (!session) return <DocumentSkeleton active={active} />;
  if (failed && !session.provider.isSynced) {
    if (!active) return null;
    return (
      <div className="grid h-full place-items-center px-6 text-center">
        <div>
          <p className="text-ink">No se ha podido conectar con el documento.</p>
          <Button
            className="mt-4"
            size="sm"
            variant="secondary"
            onClick={() => {
              setFailed(false);
              session.provider.connect();
            }}
          >
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <EditorSurface
      id={id}
      active={active}
      initialContent={initialContent}
      hasYjs={hasYjs}
      collab={session}
      peers={peers}
      readOnly={readOnly}
    />
  );
}
