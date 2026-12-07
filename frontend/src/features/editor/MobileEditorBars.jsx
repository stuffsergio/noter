import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BlockquoteIcon,
  BoldIcon,
  CodeIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  HorizontalRuleIcon,
  ItalicIcon,
  KeyboardHideIcon,
  LinkIcon,
  ListBulletIcon,
  ListOrderedIcon,
  ListTodoIcon,
  PlusIcon,
  RedoIcon,
  StrikethroughIcon,
  UnderlineIcon,
  UndoIcon,
} from "@/components/icons/Icons";
import { FLOATING } from "@/components/ui/surface";
import { cn } from "@/lib/cn";
import { useEditorStore } from "./store";
import { useEditorUi } from "./useEditorUi";

const KEYBOARD_THRESHOLD = 80;
const SCROLLER_PADDING = "7rem";

// Barras flotantes con la superficie de la navbar de la landing.
const barClass = `fixed left-1/2 z-30 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center rounded-full p-1 ${FLOATING}`;

const formatActions = [
  {
    label: "Deshacer",
    icon: UndoIcon,
    can: (editor) => canCommand(editor, "undo"),
    run: (editor) => editor.chain().focus().undo().run(),
  },
  {
    label: "Rehacer",
    icon: RedoIcon,
    can: (editor) => canCommand(editor, "redo"),
    run: (editor) => editor.chain().focus().redo().run(),
  },
  {
    label: "Negrita",
    icon: BoldIcon,
    pressed: (editor) => editor.isActive("bold"),
    run: (editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    label: "Cursiva",
    icon: ItalicIcon,
    pressed: (editor) => editor.isActive("italic"),
    run: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    label: "Subrayado",
    icon: UnderlineIcon,
    pressed: (editor) => editor.isActive("underline"),
    run: (editor) => editor.chain().focus().toggleUnderline().run(),
  },
  {
    label: "Tachado",
    icon: StrikethroughIcon,
    pressed: (editor) => editor.isActive("strike"),
    run: (editor) => editor.chain().focus().toggleStrike().run(),
  },
  {
    label: "Código en línea",
    icon: CodeIcon,
    pressed: (editor) => editor.isActive("code"),
    run: (editor) => editor.chain().focus().toggleCode().run(),
  },
  {
    label: "Título 1",
    icon: Heading1Icon,
    pressed: (editor) => editor.isActive("heading", { level: 1 }),
    run: (editor) => editor.chain().focus().setHeading({ level: 1 }).run(),
  },
  {
    label: "Título 2",
    icon: Heading2Icon,
    pressed: (editor) => editor.isActive("heading", { level: 2 }),
    run: (editor) => editor.chain().focus().setHeading({ level: 2 }).run(),
  },
  {
    label: "Título 3",
    icon: Heading3Icon,
    pressed: (editor) => editor.isActive("heading", { level: 3 }),
    run: (editor) => editor.chain().focus().setHeading({ level: 3 }).run(),
  },
  {
    label: "Lista",
    icon: ListBulletIcon,
    pressed: (editor) => editor.isActive("bulletList"),
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    label: "Lista numerada",
    icon: ListOrderedIcon,
    pressed: (editor) => editor.isActive("orderedList"),
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    label: "Tareas",
    icon: ListTodoIcon,
    pressed: (editor) => editor.isActive("taskList"),
    run: (editor) => editor.chain().focus().toggleTaskList().run(),
  },
  {
    label: "Cita",
    icon: BlockquoteIcon,
    pressed: (editor) => editor.isActive("blockquote"),
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    label: "Separador",
    icon: HorizontalRuleIcon,
    run: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  {
    label: "Enlace",
    icon: LinkIcon,
    pressed: (editor) => editor.isActive("link"),
    link: true,
  },
  {
    label: "Cerrar teclado",
    icon: KeyboardHideIcon,
    dismiss: true,
  },
];

function canCommand(editor, name) {
  const check = editor.can()[name];
  if (typeof check !== "function") return false;
  return check();
}

function editorDom(editor) {
  if (!editor || editor.isDestroyed) return null;
  try {
    return editor.view.dom instanceof HTMLElement ? editor.view.dom : null;
  } catch {
    return null;
  }
}

function blurEditor(editor) {
  editorDom(editor)?.blur();
}

function keyboardSnapshot(dom) {
  const viewport = window.visualViewport;
  const focused = Boolean(dom && document.activeElement instanceof Node && dom.contains(document.activeElement));
  if (!viewport) return { open: focused, inset: 0 };
  const overlap = window.innerHeight - viewport.height - viewport.offsetTop;
  const inset = overlap > 0 ? Math.round(overlap) : 0;
  return { open: focused && inset > KEYBOARD_THRESHOLD, inset };
}

function useEditorKeyboard(editor) {
  const [keyboard, setKeyboard] = useState({ open: false, inset: 0 });

  useEffect(() => {
    const dom = editorDom(editor);
    if (!dom) return undefined;
    let frame = 0;
    const publish = () => {
      const next = keyboardSnapshot(dom);
      setKeyboard((current) =>
        current.open === next.open && current.inset === next.inset ? current : next,
      );
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(publish);
    };
    schedule();
    dom.addEventListener("focusin", schedule);
    dom.addEventListener("focusout", schedule);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    return () => {
      cancelAnimationFrame(frame);
      dom.removeEventListener("focusin", schedule);
      dom.removeEventListener("focusout", schedule);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
    };
  }, [editor]);

  return keyboard;
}

function useScrollerInset(scrollerRef, inset) {
  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return undefined;
    node.style.paddingBottom = inset > 0 ? `calc(${SCROLLER_PADDING} + ${inset}px)` : "";
    return () => {
      node.style.paddingBottom = "";
    };
  }, [inset, scrollerRef]);
}

function useDialogOpen() {
  const [open, setOpen] = useState(() => Boolean(document.querySelector("dialog[open]")));

  useEffect(() => {
    const update = () => setOpen(Boolean(document.querySelector("dialog[open]")));
    const observer = new MutationObserver(update);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    return () => observer.disconnect();
  }, []);

  return open;
}

function useEditorRevision(editor) {
  const [, setRevision] = useState(0);

  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1);
    editor.on("transaction", refresh);
    return () => editor.off("transaction", refresh);
  }, [editor]);
}

function FormatButton({ label, pressed, disabled, dismiss, onPress, children }) {
  const fromPointer = useRef(false);
  const origin = useRef(null);

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      className={cn(
        "grid size-11 shrink-0 touch-pan-x place-items-center rounded-full text-ink disabled:opacity-50",
        pressed && "bg-ink/[0.08]",
      )}
      onPointerDown={(event) => {
        if (dismiss) {
          onPress();
          return;
        }
        if (event.cancelable) event.preventDefault();
        fromPointer.current = true;
        origin.current = { x: event.clientX, y: event.clientY, moved: false };
      }}
      onPointerMove={(event) => {
        const start = origin.current;
        if (!start) return;
        if (Math.abs(event.clientX - start.x) > 10 || Math.abs(event.clientY - start.y) > 10) {
          start.moved = true;
        }
      }}
      onPointerCancel={() => {
        origin.current = null;
      }}
      onPointerUp={() => {
        const start = origin.current;
        origin.current = null;
        if (dismiss || !start || start.moved) return;
        onPress();
      }}
      onClick={() => {
        const pointer = fromPointer.current;
        fromPointer.current = false;
        if (pointer || dismiss) return;
        onPress();
      }}
    >
      {children}
    </button>
  );
}

function FormatBar({ editor, inset, onOpenLink }) {
  useEditorRevision(editor);

  return (
    <div
      role="toolbar"
      aria-label="Formato"
      className={cn(barClass, "overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}
      style={{ bottom: inset > 0 ? `${inset}px` : "env(safe-area-inset-bottom, 0px)" }}
    >
      {formatActions.map((action) => {
        const Icon = action.icon;
        return (
          <FormatButton
            key={action.label}
            label={action.label}
            pressed={action.pressed ? action.pressed(editor) : undefined}
            disabled={action.can ? !action.can(editor) : false}
            dismiss={action.dismiss}
            onPress={() => {
              if (action.dismiss) {
                blurEditor(editor);
                return;
              }
              if (action.link) {
                onOpenLink();
                return;
              }
              if (action.can && !action.can(editor)) return;
              action.run(editor);
            }}
          >
            <Icon className="size-5" />
          </FormatButton>
        );
      })}
    </div>
  );
}

function NavButton({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full text-ink disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function documentTitle(documents, id) {
  return documents.find((item) => item.id === id)?.title || "Sin título";
}

function NavBar({ documentId }) {
  const ui = useEditorUi();
  const openTabs = useEditorStore((state) => state.openTabs);
  const documents = useEditorStore((state) => state.tree.documents);
  const [menuOpen, setMenuOpen] = useState(false);
  const root = useRef(null);
  const index = openTabs.indexOf(documentId);
  const previousId = index > 0 ? openTabs[index - 1] : null;
  const nextId = index >= 0 && index < openTabs.length - 1 ? openTabs[index + 1] : null;
  const position = index >= 0 ? index + 1 : null;

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onPointerDown(event) {
      if (root.current?.contains(event.target)) return;
      setMenuOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label="Notas"
      className={barClass}
      style={{ bottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }}
    >
      {menuOpen ? (
        <div
          role="menu"
          aria-label="Notas abiertas"
          className={cn("absolute bottom-[calc(100%+0.5rem)] left-1/2 max-h-64 w-[min(16rem,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-[18px] p-1.5", FLOATING)}
        >
          {openTabs.map((tabId) => {
            const title = documentTitle(documents, tabId);
            return (
              <button
                key={tabId}
                type="button"
                role="menuitem"
                className={cn(
                  "block w-full truncate rounded-md px-3 py-2.5 text-left text-sm text-ink",
                  tabId === documentId && "bg-ink/[0.06]",
                )}
                onClick={() => {
                  setMenuOpen(false);
                  ui.openDocument(tabId);
                }}
              >
                {title}
              </button>
            );
          })}
        </div>
      ) : null}
      <NavButton
        label="Nota anterior"
        disabled={!previousId}
        onClick={() => ui.openDocument(previousId)}
      >
        <ArrowLeftIcon className="size-5" />
      </NavButton>
      <NavButton
        label="Nota siguiente"
        disabled={!nextId}
        onClick={() => ui.openDocument(nextId)}
      >
        <ArrowRightIcon className="size-5" />
      </NavButton>
      <NavButton label="Nuevo documento" onClick={() => ui.createItem("document")}>
        <PlusIcon className="size-5" />
      </NavButton>
      <button
        type="button"
        aria-label="Notas abiertas"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
        className={cn(
          "grid h-11 min-w-11 shrink-0 place-items-center rounded-full px-3 font-mono text-sm text-ink",
          menuOpen && "bg-ink/[0.08]",
        )}
      >
        {position ?? "–"}
      </button>
    </div>
  );
}

// Título del documento encima del texto, en grande y con la fuente de la landing (móvil y escritorio).
export function DocumentTitle({ id }) {
  const title = useEditorStore((state) => documentTitle(state.tree.documents, id));
  return (
    <h1 className="mb-6 font-display text-3xl leading-[1.1] tracking-[-0.03em] break-words text-balance text-ink md:mb-10 md:text-[2.75rem]">
      {title}
    </h1>
  );
}

export function MobileEditorBars({ editor, documentId, scrollerRef, onOpenLink }) {
  const keyboard = useEditorKeyboard(editor);
  useScrollerInset(scrollerRef, keyboard.inset);
  const dialogOpen = useDialogOpen();

  if (dialogOpen) return null;
  if (keyboard.open) {
    return <FormatBar editor={editor} inset={keyboard.inset} onOpenLink={onOpenLink} />;
  }
  return <NavBar documentId={documentId} />;
}
