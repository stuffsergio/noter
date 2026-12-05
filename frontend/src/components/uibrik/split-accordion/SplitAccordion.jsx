import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

// Split Accordion de uibrik (https://uibrik.com/components/split-accordion, gratuito y de uso comercial libre),
// pasado a JSX y a los tokens de noter. Cambios respecto al original: sin TypeScript, sin modo oscuro
// y con los colores de noter (bg-surface, text-ink, accent en el foco).
//
// Secciones que forman un único bloque. Al abrir una, su margen se abre hasta un hueco y las esquinas
// de cada lado del corte se redondean mientras la respuesta aparece debajo; al cerrarla el bloque se
// vuelve a unir. La lista es flujo de bloque, así que los márgenes de dos abiertas seguidas se colapsan
// en un solo hueco. Las cabeceras son botones dentro de h3; Arriba/Abajo, Inicio y Fin se mueven entre ellas.

const EASE_OUT = [0.23, 1, 0.32, 1];
const INSET = 6; // relleno entre la sección y su fila de cabecera, px

export function SplitAccordion({
  items,
  type = "single",
  defaultOpen = [],
  open: openProp,
  onOpenChange,
  gap = 12,
  radius = 20,
  className,
}) {
  const reduce = useReducedMotion();
  const uid = useId();
  const [own, setOwn] = useState([...defaultOpen]);
  const open = openProp ?? own;
  const headers = useRef([]);

  const toggle = (i) => {
    const isOpen = open.includes(i);
    const next =
      type === "single" ? (isOpen ? [] : [i]) : isOpen ? open.filter((n) => n !== i) : [...open, i];
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next);
  };

  const onKeyDown = (e, i) => {
    const n = items.length;
    const to =
      e.key === "ArrowDown"
        ? (i + 1) % n
        : e.key === "ArrowUp"
          ? (i - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (to === null) return;
    e.preventDefault();
    headers.current[to]?.focus();
  };

  const spring = reduce ? { duration: 0 } : { type: "spring", duration: 0.4, bounce: 0 };
  const last = items.length - 1;
  // Esquinas concéntricas: la fila de hover usa el radio de la sección menos el relleno.
  const inner = Math.max(radius - INSET, 0);

  return (
    // Flujo de bloque, no flex: los márgenes verticales contiguos se colapsan.
    <div className={cn("w-full", className)}>
      {items.map((item, i) => {
        const isOpen = open.includes(i);
        // Una sección va pegada a su vecina solo mientras ninguna de las dos está abierta.
        const joinedAbove = i > 0 && !isOpen && !open.includes(i - 1);
        const joinedBelow = i < last && !isOpen && !open.includes(i + 1);
        const top = joinedAbove ? 0 : radius;
        const bottom = joinedBelow ? 0 : radius;
        const head = `${uid}-h${i}`;
        const panel = `${uid}-p${i}`;
        return (
          <motion.div
            key={i}
            initial={false}
            animate={{
              marginTop: isOpen && i > 0 ? gap : 0,
              marginBottom: isOpen && i < last ? gap : 0,
              borderTopLeftRadius: top,
              borderTopRightRadius: top,
              borderBottomLeftRadius: bottom,
              borderBottomRightRadius: bottom,
            }}
            transition={spring}
            style={{ padding: INSET }}
            className="bg-surface"
          >
            <h3 className="m-0">
              <button
                ref={(el) => {
                  headers.current[i] = el;
                }}
                id={head}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => toggle(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                style={{ borderRadius: inner }}
                className={cn(
                  "group flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 py-3 pr-2 pl-4 text-left font-display text-[17px] tracking-tight text-ink outline-none",
                  "transition-colors duration-150 hover:bg-black/[0.035]",
                  "focus-visible:ring-2 focus-visible:ring-accent/40",
                )}
              >
                {item.title}
                <Icon open={isOpen} />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panel}
                  role="region"
                  aria-labelledby={head}
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  transition={spring}
                  className="overflow-hidden"
                >
                  <motion.div
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4, filter: "blur(2px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.3, ease: EASE_OUT, delay: reduce ? 0 : 0.05 }}
                    className="pr-12 pb-3.5 pl-4 text-[15px] leading-7 text-ink/65"
                  >
                    {item.content}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

function Icon({ open }) {
  const t = { type: "spring", duration: 0.35, bounce: 0 };
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors duration-200 group-hover:text-ink",
        open && "bg-bg text-ink",
      )}
    >
      <svg
        aria-hidden
        width={17}
        height={17}
        viewBox="0 0 14 14"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
      >
        <path d="M3 7h8" />
        {/* La vertical se pliega sobre la barra: el más pasa a menos. */}
        <motion.path
          d="M7 3v8"
          initial={false}
          animate={{ scaleY: open ? 0 : 1, opacity: open ? 0 : 1 }}
          transition={t}
          style={{ transformOrigin: "7px 7px", transformBox: "view-box" }}
        />
      </svg>
    </span>
  );
}
