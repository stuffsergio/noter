import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { CursorIcon } from "@/components/icons/Icons";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";

const HOLD_MS = 10000; // tiempo que se queda el texto terminado antes de volver a empezar
const FADE_TAIL = 4; // últimos caracteres que aparecen con fundido

// Aplica todo el guion de golpe: es el estado final (para prefers-reduced-motion).
function finalText(script) {
  return script.reduce((text, action) => {
    if (action.type) return text + action.type;
    if (action.erase) return text.slice(0, -action.erase);
    return text;
  }, "");
}

// Reproduce un guion de escritura: { type }, { erase } y { wait }.
function useTypingScript(script, run) {
  const [state, setState] = useState({ step: 0, pos: 0, text: "" });
  const action = script[state.step];

  useEffect(() => {
    if (!run || !action) return undefined;
    let delay;
    let next;
    if (action.wait) {
      delay = action.wait;
      next = { step: state.step + 1, pos: 0, text: state.text };
    } else if (action.type) {
      const char = action.type[state.pos];
      // Ritmo humano pero regular: poca variación y una pausa breve en los espacios.
      delay = 78 + Math.random() * 34 + (char === " " ? 45 : 0);
      const last = state.pos + 1 >= action.type.length;
      next = { step: last ? state.step + 1 : state.step, pos: last ? 0 : state.pos + 1, text: state.text + char };
    } else {
      delay = 120;
      const last = state.pos + 1 >= action.erase;
      next = { step: last ? state.step + 1 : state.step, pos: last ? 0 : state.pos + 1, text: state.text.slice(0, -1) };
    }
    const id = setTimeout(() => setState(next), delay);
    return () => clearTimeout(id);
  }, [run, action, state]);

  return { text: state.text, done: !action, typing: Boolean(action && !action.wait && state.step > 0) };
}

function PeerCaret({ name, tone, idle }) {
  return (
    <span className="relative inline-block h-[1.2em] w-0 align-text-bottom">
      <span
        className={cn("absolute inset-y-0 left-0 w-[2px]", tone, idle && "animate-[caret_1s_steps(1)_infinite]")}
      />
      <span
        className={cn(
          "absolute bottom-full left-0 mb-0.5 flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] whitespace-nowrap text-white",
          tone,
        )}
      >
        <CursorIcon className="size-2.5" />
        {name}
      </span>
    </span>
  );
}

// Los últimos caracteres entran con un fundido corto, así la escritura no salta letra a letra.
function SmoothText({ text }) {
  const cut = Math.max(0, text.length - FADE_TAIL);
  return (
    <>
      {text.slice(0, cut)}
      {[...text.slice(cut)].map((char, index) => (
        <span key={cut + index} className="animate-[type-in_260ms_ease-out]">
          {char}
        </span>
      ))}
    </>
  );
}

// Documento en el que dos personas escriben a la vez. Se monta de nuevo en cada vuelta.
function LiveDoc({ run, reduce, onDone }) {
  const { people, scripts } = landing.features.collab;
  const [ana, leo] = people;
  const anaLine = useTypingScript(scripts[ana.name], run && !reduce);
  const leoLine = useTypingScript(scripts[leo.name], run && !reduce);
  const finished = anaLine.done && leoLine.done;

  useEffect(() => {
    if (reduce || !finished) return undefined;
    const id = setTimeout(onDone, HOLD_MS);
    return () => clearTimeout(id);
  }, [finished, onDone, reduce]);

  const lines = [
    { person: ana, tone: "bg-accent", live: anaLine, className: "" },
    { person: leo, tone: "bg-ink", live: leoLine, className: "text-ink/80" },
  ];

  return (
    <div className="mt-7 space-y-6 text-[15px] leading-relaxed">
      {lines.map(({ person, tone, live, className }) => (
        <p key={person.name} className={cn("min-h-[1.6em]", className)}>
          {reduce ? finalText(scripts[person.name]) : <SmoothText text={live.text} />}
          <PeerCaret name={person.name} tone={tone} idle={reduce || !live.typing} />
        </p>
      ))}
    </div>
  );
}

// Puntero de ratón de la tercera persona, que se pasea por el documento.
function FloatingPointer({ person, run }) {
  return (
    <motion.span
      aria-hidden="true"
      className="pointer-events-none absolute z-10 flex items-start"
      initial={{ left: "72%", top: "38%" }}
      animate={
        run
          ? { left: ["72%", "58%", "80%", "64%", "72%"], top: ["38%", "70%", "62%", "30%", "38%"] }
          : { left: "72%", top: "38%" }
      }
      transition={{ duration: 11, ease: "easeInOut", repeat: Infinity }}
    >
      <CursorIcon className="size-4 -rotate-12 text-muted drop-shadow-sm" />
      <span className="mt-3 -ml-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-white">{person.name}</span>
    </motion.span>
  );
}

export function CollabCard() {
  const { collab } = landing.features;
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { margin: "-15% 0px" });
  const [round, setRound] = useState(0);
  const run = inView && !reduce;
  const nextRound = useCallback(() => setRound((value) => value + 1), []);

  return (
    <div ref={ref} className="relative w-full rounded-lg bg-bg p-4 ring-1 ring-black/5">
      <div className="flex items-center justify-between">
        <div className="flex -space-x-2">
          {collab.people.map((person, index) => (
            <span
              key={person.name}
              title={person.name}
              className={cn(
                "grid size-8 place-items-center rounded-full font-display text-[13px] text-white ring-2 ring-bg",
                index === 0 ? "bg-accent" : index === 1 ? "bg-ink" : "bg-muted",
              )}
            >
              {person.initial}
            </span>
          ))}
        </div>
        <span className="text-[13px] text-muted">
          {collab.people.length} {collab.present}
        </span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={round}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        >
          <LiveDoc run={run} reduce={reduce} onDone={nextRound} />
        </motion.div>
      </AnimatePresence>
      {!reduce && <FloatingPointer person={collab.people[2]} run={run} />}
    </div>
  );
}
