import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  FileIcon,
  FolderIcon,
  PlusIcon,
  SidebarIcon,
} from "@/components/icons/Icons";
import { Loader } from "@/components/ui/Loader";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";
import { initialState, storyAt } from "./editorStory";

// Maqueta del editor del hero. Al cargar, la primera nota se escribe sola (intro con temporizador).
// Con `skipIntro` la intro se da por terminada (el hero lo activa en cuanto la ventana empieza a salir).
// Si recibe `progress` (MotionValue 0..1, sale del scroll del hero), dibuja la demo guiada por scroll:
// el estado sale de `storyAt` en editorStory.js, así que la demo avanza y se rebobina con el scroll.

const CHAR_MS = 42;
const BLOCK_PAUSE = 9; // pasos extra (de CHAR_MS) al terminar cada bloque
const START_DELAY = 700;
const EASE_OUT = [0.23, 1, 0.32, 1];

// Convierte los bloques de la intro en una línea de tiempo: cada paso es un carácter o una pausa.
function buildTimeline(blocks) {
  const marks = [];
  let total = 0;
  for (const block of blocks) {
    const prefix = block.prefix?.length ?? 0;
    const start = total;
    total += prefix + block.text.length;
    marks.push({ start, prefix, end: total });
    total += BLOCK_PAUSE;
  }
  return { marks, total };
}

// Avance de la demo por scroll, redondeado para no re-renderizar en cada píxel.
function useStoryProgress(progress) {
  const [t, setT] = useState(() => progress?.get() ?? 0);
  useEffect(() => {
    if (!progress) return undefined;
    return progress.on("change", (value) => setT(Math.round(value * 1000) / 1000));
  }, [progress]);
  return t;
}

function Caret({ peer }) {
  if (peer) {
    return (
      <span aria-hidden="true" className="relative ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.15em] bg-success">
        <span className="absolute -top-[1.35em] left-0 rounded-[4px] bg-success px-1 py-px font-sans text-[10px] leading-tight text-white">
          {peer}
        </span>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.15em] animate-[caret_1s_steps(1)_infinite] bg-accent"
    />
  );
}

function MenuList({ items, active, className }) {
  return (
    <motion.ul
      initial={{ opacity: 0, y: -4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className={cn(
        "absolute z-10 w-52 rounded-md border border-line bg-bg p-1 shadow-[0_12px_32px_-12px_rgba(5,5,5,0.18)]",
        className,
      )}
    >
      {items.map((item, index) =>
        item === null ? (
          <li key={`sep-${index}`} className="my-1 h-px bg-line" />
        ) : (
          <li
            key={item.label ?? item}
            className={cn(
              "flex h-7 items-center justify-between rounded-sm px-2 text-[13px]",
              index === active && "bg-surface",
            )}
          >
            {item.label ?? item}
            {item.shortcut ? <span className="font-mono text-[11px] text-muted">{item.shortcut}</span> : null}
          </li>
        ),
      )}
    </motion.ul>
  );
}

// Texto con una palabra seleccionada (resaltado) o en negrita.
function Rich({ text, block }) {
  const word = block.bold ?? block.selected;
  const at = word ? text.indexOf(word) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className={cn(block.bold ? "font-semibold" : "rounded-[3px] bg-accent/15")}>
        {text.slice(at, at + word.length)}
      </span>
      {text.slice(at + word.length)}
    </>
  );
}

function Block({ block, caret, peer }) {
  const prefix = block.prefix?.length ?? 0;
  const prefixDone = block.typed >= prefix;
  const visible = block.text.slice(0, Math.max(0, block.typed - prefix));
  const mark = caret ? <Caret /> : peer ? <Caret peer={peer} /> : null;

  // Mientras se escribe el atajo Markdown, la línea es un párrafo con el texto en bruto.
  if (!prefixDone) {
    return (
      <p className="text-[15px] leading-relaxed">
        <span className="font-mono text-muted">{block.prefix.slice(0, block.typed)}</span>
        {mark}
      </p>
    );
  }

  if (block.kind === "h1") {
    return (
      <h3 className="font-display text-2xl leading-tight tracking-tight sm:text-[1.9rem]">
        {visible}
        {mark}
      </h3>
    );
  }

  if (block.kind === "task") {
    return (
      <div className="flex items-start gap-2.5 text-[15px] leading-relaxed">
        <span
          className={cn(
            "mt-[3px] grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors duration-150",
            block.checked ? "border-accent bg-accent text-white" : "border-muted/60 bg-bg",
          )}
        >
          {block.checked && <CheckIcon className="size-3" strokeWidth="2.6" />}
        </span>
        <span className={cn("transition-colors duration-150", block.checked && "text-muted line-through decoration-muted/60")}>
          {visible}
          {mark}
        </span>
      </div>
    );
  }

  if (block.kind === "quote") {
    return (
      <blockquote className="border-l-2 border-accent/40 pl-4 text-[15px] leading-relaxed text-ink/75">
        {visible}
        {mark}
      </blockquote>
    );
  }

  if (block.kind === "code") {
    return (
      <pre className="rounded-md bg-surface px-4 py-3 font-mono text-[12.5px] leading-6 whitespace-pre-wrap text-ink/85">
        {visible.split("\n").map((line, index, lines) => (
          <span key={index} className={cn("block min-h-6", line.startsWith("//") && "text-muted")}>
            {line}
            {index === lines.length - 1 && mark}
          </span>
        ))}
      </pre>
    );
  }

  return (
    <p className="text-[15px] leading-relaxed text-ink/85">
      <Rich text={visible} block={block} />
      {mark}
    </p>
  );
}

export function EditorMock({ className, progress, skipIntro = false }) {
  const { demo } = landing;
  const people = landing.features.collab.people;
  const reduce = useReducedMotion();
  const t = useStoryProgress(progress);

  // Intro: la primera nota se escribe sola al cargar. Si la demo de scroll ya empezó, se da por terminada.
  const { marks, total } = useMemo(() => buildTimeline(demo.blocks), [demo.blocks]);
  const [step, setStep] = useState(0);
  const introDone = reduce || skipIntro || t > 0 || step >= total;
  const current = introDone ? total : step;

  useEffect(() => {
    if (introDone) return undefined;
    const id = setTimeout(() => setStep((value) => value + 1), step === 0 ? START_DELAY : CHAR_MS);
    return () => clearTimeout(id);
  }, [introDone, step]);

  // Tras la intro, la primera tarea se marca como hecha.
  const [introChecked, setIntroChecked] = useState(false);
  useEffect(() => {
    if (!introDone) return undefined;
    const id = setTimeout(() => setIntroChecked(true), reduce || skipIntro || t > 0 ? 0 : 900);
    return () => clearTimeout(id);
  }, [introDone, reduce, skipIntro, t]);

  const state = useMemo(() => {
    if (t > 0) return storyAt(demo, t);
    const base = initialState(demo);
    // Aplica el avance de la intro sobre la primera nota.
    base.docs[demo.activeDoc] = base.docs[demo.activeDoc].map((block, index) => {
      const mark = marks[index];
      return {
        ...block,
        typed: Math.max(0, Math.min(current - mark.start, mark.end - mark.start)),
        hidden: current <= mark.start && index !== 0,
        checked: block.check && introChecked,
      };
    });
    const typingIndex = marks.findIndex((mark) => current < mark.end + BLOCK_PAUSE);
    base.caret = introDone ? "end" : demo.blocks[typingIndex]?.id;
    base.typing = !introDone && current > 0;
    return base;
  }, [t, demo, marks, current, introDone, introChecked]);

  const blocks = state.docs[state.doc].filter((block) => !block.hidden);
  const peer = people.find((person) => person.id === state.peer);
  const menuItems = state.menu?.kind === "slash" ? demo.slashMenu : demo.contextMenu;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg bg-bg text-left text-ink shadow-[0_40px_90px_-30px_rgba(42,67,141,0.55)] ring-1 ring-black/5",
        className,
      )}
      aria-hidden="true"
    >
      {/* TopBar */}
      <div className="flex h-11 items-center gap-2 border-b border-line px-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-sm text-muted">
          <SidebarIcon className="size-[18px]" />
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
          {demo.tabs.map((tab) => {
            const active = tab === state.doc;
            return (
              <span
                key={tab}
                className={cn(
                  "flex h-8 shrink-0 items-center gap-2 rounded-md border px-3 text-[13px] transition-colors duration-200",
                  active ? "border-line bg-bg text-ink" : "border-transparent text-muted",
                )}
              >
                {tab}
                {active && state.typing ? (
                  <span className="size-1.5 rounded-full bg-ink" />
                ) : (
                  <CloseIcon className="size-3 opacity-60" />
                )}
              </span>
            );
          })}
        </div>
        <span className="hidden items-center gap-1.5 text-[12px] text-muted sm:flex">
          {state.typing ? (
            <>
              <Loader label={demo.saving} /> {demo.saving}
            </>
          ) : (
            <>
              <CheckIcon className="size-3.5 text-success" /> {demo.saved}
            </>
          )}
        </span>
        <span className="flex shrink-0 items-center">
          <AnimatePresence initial={false}>
            {peer && (
              <motion.img
                key={peer.id}
                src={peer.src}
                alt=""
                initial={{ opacity: 0, scale: 0.6, x: 8 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.6, x: 8 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
                className="-mr-1.5 size-7 rounded-full object-cover ring-2 ring-bg"
              />
            )}
          </AnimatePresence>
          <span className="relative grid size-7 place-items-center rounded-full bg-accent font-display text-[12px] text-white ring-2 ring-bg">
            {demo.user}
          </span>
        </span>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-52 shrink-0 border-r border-line bg-[#fafafa] p-2.5 md:block">
          <div className="flex items-center justify-between px-1.5 pb-2 text-[12px] text-muted">
            <span>Mis notas</span>
            <span className="flex gap-1">
              <FileIcon className="size-3.5" />
              <PlusIcon className="size-3.5" />
            </span>
          </div>
          <ul className="space-y-0.5 text-[13px]">
            {demo.tree.map((folder) => {
              const open = state.open.includes(folder.name);
              return (
                <li key={folder.name}>
                  <span className="flex h-7 items-center gap-1.5 rounded-sm px-1.5">
                    <ChevronIcon
                      className={cn("size-3 text-muted transition-transform duration-200", open && "rotate-90")}
                    />
                    <FolderIcon className="size-3.5 text-muted" />
                    {folder.name}
                  </span>
                  <div
                    className={cn(
                      "grid transition-[grid-template-rows] duration-300 ease-out",
                      open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <ul className="space-y-0.5 overflow-hidden">
                      {folder.docs.map((doc) => (
                        <li
                          key={doc}
                          className={cn(
                            "flex h-7 items-center gap-1.5 rounded-sm pr-1.5 pl-[30px] transition-colors duration-200",
                            doc === state.doc
                              ? "bg-line/70 text-ink"
                              : doc === state.hover
                                ? "bg-line/40 text-ink"
                                : "text-ink/75",
                          )}
                        >
                          <FileIcon className="size-3.5 text-muted" />
                          {doc}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Documento: alto fijo para que la ventana no cambie de tamaño entre notas. */}
        <div className="h-[340px] flex-1 overflow-hidden px-6 py-7 sm:h-[380px] sm:px-12 sm:py-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={state.doc}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="max-w-xl space-y-3"
            >
              {blocks.map((block) => (
                <div key={block.id} className="relative">
                  <Block
                    block={block}
                    caret={state.caret === block.id}
                    peer={state.peerCaret === block.id ? peer?.name : null}
                  />
                  <AnimatePresence>
                    {state.menu?.block === block.id && (
                      <MenuList
                        key={state.menu.kind}
                        items={menuItems}
                        active={state.menu.active}
                        // El menú / se abre hacia arriba: la línea con "/" es la última de la nota.
                        className={
                          state.menu.kind === "context"
                            ? "top-full left-24 mt-1.5 origin-top-left"
                            : "bottom-full left-0 mb-1.5 origin-bottom-left"
                        }
                      />
                    )}
                  </AnimatePresence>
                </div>
              ))}
              {state.caret === "end" && (
                <p className="text-[15px] leading-relaxed">
                  <Caret />
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
