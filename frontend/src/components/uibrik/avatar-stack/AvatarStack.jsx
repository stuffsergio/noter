import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { CloseIcon } from "@/components/icons/Icons";
import { cn } from "@/lib/cn";

// Avatar Stack de uibrik (https://uibrik.com/components/avatar-stack, gratuito y de uso comercial libre),
// pasado a JSX y a los tokens de noter. Cambios respecto al original:
// - Sin TypeScript, sin modo oscuro y sin @tabler/icons-react (usa CloseIcon de noter).
// - Cada persona puede llevar `online`: true pinta un punto verde abajo a la derecha;
//   false pone la foto en blanco y negro (o atenúa la inicial si no hay foto).
// - `avatarClassName` cambia el fondo de los avatares (en el editor van sobre gris y son blancos).
//
// Fila de avatares que se solapan y se abren un poco al pasar el ratón. Al pulsarla, la fila se
// convierte en una tarjeta con la lista de nombres; cada avatar viaja de su sitio en la fila a su
// sitio en la lista con animación de layout. La tarjeta va en absoluto sobre un hueco del tamaño
// de la fila, así que abrirla no mueve nada de la página.

const PAD = 8; // relleno de la tarjeta, px
const GAP = 8; // separación entre filas de la lista, px
const FAN = 5; // cuánto se abre cada solape al pasar el ratón, px
const EASE = [0.23, 1, 0.32, 1];

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

function Avatar({ person, size, className }) {
  return (
    <span className="relative shrink-0" style={{ width: size, height: size }}>
      <span
        style={{ width: size, height: size, fontSize: size * 0.34, borderRadius: size / 2 }}
        className={cn(
          "grid place-items-center overflow-hidden bg-surface font-medium text-ink/70 ring-2 ring-bg select-none",
          className,
          // Sin foto no hay color que quitar: la inicial se atenúa en su lugar.
          person.online === false && (person.src ? "grayscale" : "text-ink/45"),
        )}
      >
        {person.src ? (
          <img src={person.src} alt="" draggable={false} decoding="async" className="size-full object-cover" />
        ) : (
          initials(person.name)
        )}
      </span>
      {person.online && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 bottom-0.5 rounded-full bg-success ring-[1.5px] ring-bg"
          style={{ width: Math.round(size * 0.24), height: Math.round(size * 0.24) }}
        />
      )}
    </span>
  );
}

export function AvatarStack({
  people,
  max = 4,
  size = 40,
  overlap = 12,
  trigger = "click",
  label,
  closeLabel = "Cerrar",
  className,
  avatarClassName,
}) {
  const reduceMotion = useReducedMotion();
  const uid = useId();
  const root = useRef(null);
  const toggle = useRef(null);
  const card = useRef(null);
  const [open, setOpen] = useState(false);
  const [cardSize, setCardSize] = useState(null);
  const [fanned, setFanned] = useState(false);

  const shown = Math.min(max, people.length);
  const extra = people.length - shown;
  const slots = shown + (extra > 0 ? 1 : 0);
  const width = slots * size - Math.max(0, slots - 1) * overlap;
  const tuck = fanned && !open && !reduceMotion ? overlap - FAN : overlap;
  const visible = open ? people : people.slice(0, shown);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    const onDown = (event) => {
      if (trigger === "click" && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, trigger]);

  // Tamaño real de la tarjeta abierta, medido antes de pintar para que la superficie no salte.
  useLayoutEffect(() => {
    const el = card.current;
    if (!open || !el) return undefined;
    const measure = () => setCardSize({ width: el.offsetWidth, height: el.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  const instant = { duration: 0 };
  const spring = (delay = 0) =>
    reduceMotion
      ? instant
      : open
        ? { type: "spring", visualDuration: 0.42, bounce: 0.2, delay }
        : { type: "spring", visualDuration: 0.3, bounce: 0, delay };
  // Al abrir salen de la fila del primero al último; al cerrar vuelven del último al primero.
  const stagger = (index) => (open ? index * 0.022 : (visible.length - 1 - index) * 0.012);
  const frame =
    open && cardSize
      ? { width: cardSize.width, height: cardSize.height }
      : { width: width + PAD * 2, height: size + PAD * 2 };
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };

  const listId = `${uid}-list`;

  return (
    <div
      ref={root}
      className={cn("relative inline-block", className)}
      style={{ width, height: size }}
      onPointerEnter={() => (trigger === "hover" ? setOpen(true) : setFanned(true))}
      onPointerLeave={() => (trigger === "hover" ? setOpen(false) : setFanned(false))}
    >
      <LayoutGroup id={uid}>
        <div
          ref={card}
          className="absolute z-20"
          style={{
            top: -PAD,
            left: -PAD,
            padding: PAD,
            minWidth: open ? 220 : undefined,
            borderRadius: open ? 24 : size / 2 + PAD,
          }}
        >
          {/* Superficie de la tarjeta: crece de una píldora alrededor de la fila a la tarjeta entera. */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ ...frame, borderRadius: open ? 24 : size / 2 + PAD, opacity: open ? 1 : 0 }}
            transition={{
              default: spring(),
              opacity: reduceMotion ? instant : { duration: open ? 0.18 : 0.22, ease: EASE, delay: open ? 0 : 0.08 },
            }}
            className="absolute top-0 left-0 bg-bg shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.18)]"
          />

          {/* Cubre la fila y luego la tarjeta: todo el grupo es un único control que conserva el foco. */}
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            aria-label={label ?? `${people.length} personas`}
            onClick={trigger === "click" ? () => setOpen((value) => !value) : undefined}
            onFocus={trigger === "hover" ? () => setOpen(true) : undefined}
            onBlur={trigger === "hover" ? () => setOpen(false) : undefined}
            className="absolute inset-0 z-10 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
          />

          {/* Sigue el tamaño de la superficie para que el botón de cerrar llegue con la esquina. */}
          <motion.div
            initial={false}
            animate={frame}
            transition={spring()}
            className="pointer-events-none absolute top-0 left-0 z-30"
          >
            <AnimatePresence mode="popLayout" anchorX="left">
              {open && trigger === "click" && (
                <motion.button
                  type="button"
                  aria-label={closeLabel}
                  onClick={close}
                  initial={{ opacity: 0, scale: 0.5, filter: "blur(0px)" }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    filter: "blur(0px)",
                    transition: reduceMotion ? instant : { type: "spring", visualDuration: 0.3, bounce: 0.3, delay: 0.14 },
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.7,
                    filter: "blur(2px)",
                    transition: reduceMotion
                      ? instant
                      : { duration: 0.26, ease: [0.4, 0, 0.2, 1], opacity: { duration: 0.2, delay: 0.04, ease: "easeOut" } },
                  }}
                  whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                  className="pointer-events-auto absolute -top-2 -right-2 grid size-6 cursor-pointer place-items-center rounded-full bg-bg text-muted shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_6px_-1px_rgb(0_0_0/0.15)] outline-none transition-colors duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/40"
                >
                  <CloseIcon className="size-3" />
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>

          <ul
            id={listId}
            aria-hidden={!open || undefined}
            className={cn("relative flex", open ? "flex-col pr-3" : "flex-row items-center")}
            style={{ gap: open ? GAP : 0 }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((person, index) => {
                const late = index >= shown;
                // Quien no cabe en la fila vive en la ficha "+N": sale de ella y vuelve a ella.
                const chip = { x: shown * (size - overlap), y: -index * (size + GAP), scale: 0.7 };
                return (
                  <motion.li
                    key={person.id}
                    layout="position"
                    initial={late ? { ...chip, opacity: 0 } : false}
                    animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    exit={
                      late
                        ? {
                            ...chip,
                            opacity: 0,
                            transition: reduceMotion
                              ? instant
                              : { type: "spring", visualDuration: 0.24, bounce: 0, opacity: { duration: 0.12, ease: EASE } },
                          }
                        : { opacity: 0, transition: reduceMotion ? instant : { duration: 0.1 } }
                    }
                    transition={{
                      layout: spring(stagger(index)),
                      default: spring(stagger(index)),
                      opacity: reduceMotion ? instant : { duration: 0.12, delay: stagger(index) },
                    }}
                    className="relative flex items-center gap-3"
                    style={{
                      height: size,
                      marginLeft: open || index === 0 ? 0 : -tuck,
                      zIndex: open ? undefined : shown - index,
                    }}
                  >
                    <Avatar person={person} size={size} className={avatarClassName} />
                    <AnimatePresence mode="popLayout">
                      {open && (
                        <motion.span
                          initial={{ opacity: 0, x: -6, filter: "blur(3px)" }}
                          animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                          exit={{ opacity: 0, filter: "blur(3px)", transition: reduceMotion ? instant : { duration: 0.06 } }}
                          transition={reduceMotion ? instant : { duration: 0.28, delay: 0.2 + index * 0.03, ease: EASE }}
                          className="flex min-w-0 flex-col"
                        >
                          <span className="truncate text-sm leading-tight font-medium text-ink">{person.name}</span>
                          {person.role && (
                            <span className="truncate text-xs leading-tight text-muted">{person.role}</span>
                          )}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
              {!open && extra > 0 && (
                <motion.li
                  key="more"
                  layout="position"
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6, transition: reduceMotion ? instant : { duration: 0.12 } }}
                  transition={{ layout: spring(), default: spring(0.12) }}
                  style={{ width: size, height: size, marginLeft: -tuck, fontSize: size * 0.32, borderRadius: size / 2 }}
                  className="grid shrink-0 place-items-center bg-ink font-medium text-bg tabular-nums ring-2 ring-bg"
                >
                  +{extra}
                </motion.li>
              )}
            </AnimatePresence>
          </ul>
        </div>
      </LayoutGroup>
    </div>
  );
}
