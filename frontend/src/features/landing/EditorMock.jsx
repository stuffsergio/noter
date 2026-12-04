import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "motion/react";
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

const CHAR_MS = 42;
const BLOCK_PAUSE = 9; // pasos extra (de CHAR_MS) al terminar cada bloque
const START_DELAY = 700;

// Convierte los bloques en una línea de tiempo: cada paso es un carácter o una pausa.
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

function Caret() {
  return (
    <span
      aria-hidden="true"
      className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.15em] animate-[caret_1s_steps(1)_infinite] bg-accent"
    />
  );
}

function Block({ block, typed, prefix, active, checked }) {
  const prefixDone = typed >= prefix;
  const visible = block.text.slice(0, Math.max(0, typed - prefix));

  // Mientras se escribe el atajo Markdown, la línea es un párrafo con el texto en bruto.
  if (!prefixDone) {
    return (
      <p className="text-[15px] leading-relaxed">
        <span className="font-mono text-muted">{block.prefix.slice(0, typed)}</span>
        {active && <Caret />}
      </p>
    );
  }

  if (block.kind === "h1") {
    return (
      <h3 className="font-display text-2xl leading-tight tracking-tight sm:text-[1.9rem]">
        {visible}
        {active && <Caret />}
      </h3>
    );
  }

  if (block.kind === "task") {
    return (
      <div className="flex items-start gap-2.5 text-[15px] leading-relaxed">
        <span
          className={cn(
            "mt-[3px] grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors duration-150",
            checked ? "border-accent bg-accent text-white" : "border-muted/60 bg-bg",
          )}
        >
          {checked && <CheckIcon className="size-3" strokeWidth="2.6" />}
        </span>
        <span className={cn(checked && "text-muted line-through decoration-muted/60")}>
          {visible}
          {active && <Caret />}
        </span>
      </div>
    );
  }

  return (
    <p className="text-[15px] leading-relaxed text-ink/85">
      {visible}
      {active && <Caret />}
    </p>
  );
}

export function EditorMock({ className }) {
  const { demo } = landing;
  const reduce = useReducedMotion();
  const { marks, total } = useMemo(() => buildTimeline(demo.blocks), [demo.blocks]);
  const [step, setStep] = useState(0);
  const done = reduce || step >= total;
  const current = reduce ? total : step;

  useEffect(() => {
    if (reduce || step >= total) return undefined;
    const id = setTimeout(() => setStep((value) => value + 1), step === 0 ? START_DELAY : CHAR_MS);
    return () => clearTimeout(id);
  }, [reduce, step, total]);

  // Tras terminar de escribir, la primera tarea se marca como hecha.
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (!done) return undefined;
    const id = setTimeout(() => setChecked(true), reduce ? 0 : 900);
    return () => clearTimeout(id);
  }, [done, reduce]);

  const activeBlock = marks.findIndex((mark) => current < mark.end + BLOCK_PAUSE);
  const saving = !done && current > 0;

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
            const active = tab === demo.activeDoc;
            return (
              <span
                key={tab}
                className={cn(
                  "flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-[13px]",
                  active ? "border border-line bg-bg text-ink" : "text-muted",
                )}
              >
                {tab}
                {active && saving ? (
                  <span className="size-1.5 rounded-full bg-ink" />
                ) : (
                  <CloseIcon className="size-3 opacity-60" />
                )}
              </span>
            );
          })}
        </div>
        <span className="hidden items-center gap-1.5 text-[12px] text-muted sm:flex">
          {saving ? (
            <>
              <Loader label={demo.saving} /> {demo.saving}
            </>
          ) : (
            <>
              <CheckIcon className="size-3.5 text-success" /> {demo.saved}
            </>
          )}
        </span>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent font-display text-[12px] text-white">
          {demo.user}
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
            {demo.tree.map((folder) => (
              <li key={folder.name}>
                <span className="flex h-7 items-center gap-1.5 rounded-sm px-1.5">
                  <ChevronIcon className={cn("size-3 text-muted", folder.open && "rotate-90")} />
                  <FolderIcon className="size-3.5 text-muted" />
                  {folder.name}
                </span>
                {folder.open && (
                  <ul className="space-y-0.5">
                    {folder.docs.map((doc) => (
                      <li
                        key={doc}
                        className={cn(
                          "flex h-7 items-center gap-1.5 rounded-sm pr-1.5 pl-[30px]",
                          doc === demo.activeDoc ? "bg-line/70 text-ink" : "text-ink/75",
                        )}
                      >
                        <FileIcon className="size-3.5 text-muted" />
                        {doc}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </aside>

        {/* Documento */}
        <div className="min-h-[300px] flex-1 px-6 py-7 sm:min-h-[340px] sm:px-12 sm:py-10">
          <div className="max-w-xl space-y-3">
            {demo.blocks.map((block, index) => {
              const mark = marks[index];
              if (current <= mark.start && index !== 0) return null;
              const typed = Math.min(current - mark.start, mark.end - mark.start);
              return (
                <Block
                  key={block.text}
                  block={block}
                  typed={Math.max(0, typed)}
                  prefix={mark.prefix}
                  active={!done && index === activeBlock}
                  checked={block.check && checked}
                />
              );
            })}
            {done && (
              <p className="text-[15px] leading-relaxed">
                <Caret />
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
