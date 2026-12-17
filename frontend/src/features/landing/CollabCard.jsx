import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { AvatarStack } from "@/components/uibrik/avatar-stack/AvatarStack";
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

// Puntero de otra persona al estilo de los cursores de equipo (como Showcase Pointer de ReactDrops,
// recreado aquí): flecha sólida de su color con un borde blanco fino y, abajo a la derecha, una
// pastilla con su nombre del mismo color. `fill` es el color de texto (para la flecha) y `tone` el fondo.
function PointerArrow({ fill }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={cn("size-4 drop-shadow-[0_1px_1.5px_rgba(5,5,5,0.25)]", fill)}
    >
      <path
        d="M2.2 1.6 13.6 6.3c.7.3.6 1.2-.1 1.4L8.9 9l-1.4 4.6c-.2.7-1.2.8-1.4.1L1.6 2.2c-.2-.4.2-.8.6-.6Z"
        fill="currentColor"
        stroke="white"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NameTag({ name, tone }) {
  return (
    <span
      className={cn(
        "rounded-[6px] px-1.5 py-[3px] text-[12px] leading-none font-medium whitespace-nowrap text-white shadow-[0_1px_2px_rgba(5,5,5,0.2)]",
        tone,
      )}
    >
      {name}
    </span>
  );
}

function PeerCaret({ name, tone, fill, idle }) {
  return (
    <span className="relative inline-block h-[1.2em] w-0 align-text-bottom">
      <span
        className={cn("absolute inset-y-0 left-0 w-[2px]", tone, idle && "animate-[caret_1s_steps(1)_infinite]")}
      />
      {/* La punta de la flecha toca el cursor de texto; el nombre va encima, a la derecha. Todo cae en el
          hueco que queda después del texto, así que no tapa nada. */}
      <span className="pointer-events-none absolute -top-1 left-[3px]">
        <PointerArrow fill={fill} />
      </span>
      <span className="pointer-events-none absolute bottom-full left-3 mb-0.5">
        <NameTag name={name} tone={tone} />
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
    { person: ana, tone: "bg-accent", fill: "text-accent", live: anaLine, className: "" },
    { person: leo, tone: "bg-ink", fill: "text-ink", live: leoLine, className: "text-ink/80" },
  ];

  return (
    <div className="mt-8 space-y-7 text-[15px] leading-relaxed">
      {lines.map(({ person, tone, fill, live, className }) => (
        <p key={person.name} className={cn("min-h-[1.6em]", className)}>
          {reduce ? finalText(scripts[person.name]) : <SmoothText text={live.text} />}
          <PeerCaret name={person.name} tone={tone} fill={fill} idle={reduce || !live.typing} />
        </p>
      ))}
    </div>
  );
}

// Puntero de ratón de la tercera persona, que se pasea por el documento. La etiqueta va un poco por
// detrás de la flecha (mismo recorrido con un leve retraso), como una mano que arrastra la pastilla.
const DRIFT = {
  left: ["72%", "58%", "80%", "64%", "72%"],
  top: ["38%", "70%", "62%", "30%", "38%"],
};
const REST = { left: "72%", top: "38%" };

function FloatingPointer({ person, run }) {
  const travel = (delay) => ({ duration: 11, ease: "easeInOut", repeat: Infinity, delay });
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      <motion.span className="absolute" initial={REST} animate={run ? DRIFT : REST} transition={travel(0)}>
        <PointerArrow fill="text-muted" />
      </motion.span>
      <motion.span
        className="absolute mt-4 ml-3"
        initial={REST}
        animate={run ? DRIFT : REST}
        transition={travel(0.12)}
      >
        <NameTag name={person.name} tone="bg-muted" />
      </motion.span>
    </span>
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
  const online = collab.people.filter((person) => person.online).length;

  return (
    // min-h: la lista de personas abierta (4 filas) cabe dentro de la tarjeta sin salirse por abajo.
    <div ref={ref} className="relative min-h-[184px] w-full rounded-lg bg-bg p-4 ring-1 ring-black/5">
      <div className="flex items-center justify-between">
        <AvatarStack
          people={collab.people}
          size={32}
          overlap={9}
          label={`${collab.people.length} personas en el documento`}
          className="z-20"
        />
        <span className="text-[13px] text-muted">
          {online} {collab.present}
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
