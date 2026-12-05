import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLenis } from "lenis/react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { landing } from "@/content/landing";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { SectionHeader } from "../SectionHeader";

function Keycap({ children, className }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-9 min-w-9 items-center justify-center rounded-sm border border-line border-b-[3px] bg-bg px-2.5 font-mono text-sm text-ink transition-colors duration-300",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

function MenuList({ items, highlight = 0 }) {
  return (
    <ul className="w-60 rounded-lg border border-line bg-bg p-1.5 shadow-[0_12px_32px_-12px_rgba(5,5,5,0.18)]">
      {items.map((item, index) =>
        item === null ? (
          <li key={`sep-${index}`} className="my-1.5 h-px bg-line" />
        ) : (
          <li
            key={item.label ?? item}
            className={cn(
              "flex h-8 items-center justify-between rounded-sm px-2.5 text-[14px]",
              index === highlight && "bg-surface",
            )}
          >
            {item.label ?? item}
            {item.shortcut ? <span className="font-mono text-xs text-muted">{item.shortcut}</span> : null}
          </li>
        ),
      )}
    </ul>
  );
}

function Result({ step }) {
  if (step.id === "heading") {
    return (
      <p className="font-display text-4xl leading-tight tracking-tight">{step.input.replace(/^#\s/, "")}</p>
    );
  }
  if (step.id === "slash") {
    return (
      <div>
        <p className="text-[16px]">
          /<span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[0.15em] bg-accent" />
        </p>
        <div className="mt-2">
          <MenuList items={step.menu} />
        </div>
      </div>
    );
  }
  if (step.id === "code") {
    return (
      <pre className="overflow-x-auto rounded-md bg-[#f7f7f7] p-5 font-mono text-[14px] leading-relaxed">
        <span className="text-muted">{step.sample.comment}</span>
        {"\n"}
        <span className="text-accent">const</span> {step.sample.name} ={" "}
        <span className="text-success">{step.sample.value}</span>;
      </pre>
    );
  }
  return (
    <div>
      <p className="text-[16px] leading-relaxed">
        {step.sample.before}
        <span className="rounded-[3px] bg-accent/15">{step.sample.word}</span>
        {step.sample.after}
      </p>
      <div className="mt-2 ml-24">
        <MenuList items={step.menu} highlight={4} />
      </div>
    </div>
  );
}

// En escritorio (lg) la sección es alta y su contenido se queda fijo (sticky) mientras se recorre:
// al hacer scroll hacia abajo, los gestos se seleccionan del primero al último. Pulsar un gesto lleva
// el scroll a su tramo, así scroll y selección no se desincronizan. En móvil se elige pulsando.
// Si el contenido es más alto que la pantalla, se fija por abajo (top negativo) para ver tabs y panel.
export function CommanderSection() {
  const { commander } = landing;
  const steps = commander.steps;
  const reduce = useReducedMotion();
  const pinned = useMediaQuery("(min-width: 1024px)");
  const lenis = useLenis();
  const track = useRef(null);
  const stage = useRef(null);
  const [stickyTop, setStickyTop] = useState(0);
  const [activeId, setActiveId] = useState(steps[0].id);
  const activeIndex = steps.findIndex((step) => step.id === activeId);
  const active = steps[activeIndex];

  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (!pinned) return;
    const index = Math.min(steps.length - 1, Math.floor(p * steps.length));
    setActiveId(steps[index].id);
  });

  useEffect(() => {
    if (!pinned) return undefined;
    const measure = () => setStickyTop(Math.min(0, window.innerHeight - stage.current.offsetHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pinned]);

  // Con la sección fijada, pulsar un gesto hace scroll hasta el centro de su tramo.
  const select = (index) => {
    if (!pinned || !track.current) {
      setActiveId(steps[index].id);
      return;
    }
    const top = track.current.getBoundingClientRect().top + window.scrollY;
    const range = track.current.offsetHeight - window.innerHeight;
    const target = top + ((index + 0.5) / steps.length) * range;
    if (lenis) lenis.scrollTo(target, { duration: reduce ? 0 : 0.8 });
    else window.scrollTo(0, target);
  };

  return (
    <section id="como-usar" ref={track} className="scroll-mt-24 px-5 sm:px-6 lg:h-[340vh]">
      <div
        ref={stage}
        style={pinned ? { top: stickyTop } : undefined}
        className="flex min-h-screen items-center py-24 lg:sticky lg:py-12"
      >
        <div className="mx-auto w-full max-w-6xl">
          <SectionHeader title={commander.title} subtitle={commander.subtitle} aside={commander.caption} />

          <div className="mt-16 grid gap-3 lg:mt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div role="tablist" aria-label={commander.title} className="flex flex-col gap-2">
              {steps.map((step, index) => {
                const selected = step.id === activeId;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    id={`gesto-${step.id}`}
                    aria-selected={selected}
                    aria-controls="gesto-panel"
                    onClick={() => select(index)}
                    className={cn(
                      "relative isolate flex items-center gap-4 rounded-lg px-4 py-4 text-left transition-colors duration-150",
                      !selected && "hover:bg-surface/60",
                    )}
                  >
                    {/* Fondo de la pestaña activa: uno solo que se desliza de una a otra. */}
                    {selected && (
                      <motion.span
                        layoutId="gesto-activo"
                        aria-hidden="true"
                        transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.12 }}
                        className="absolute inset-0 -z-10 rounded-lg bg-surface"
                      />
                    )}
                    <span className="flex w-32 shrink-0 items-center gap-1.5">
                      <Keycap className={cn(selected && "border-accent/40 text-accent")}>{step.key}</Keycap>
                      {step.hint ? <span className="text-sm text-muted">{step.hint}</span> : null}
                    </span>
                    <span className={cn("text-[16px] transition-colors duration-300", selected ? "text-ink" : "text-ink/65")}>{step.text}</span>
                  </button>
                );
              })}
              <Link
                to="/docs"
                className="mt-4 inline-flex h-11 items-center self-start rounded-full border border-line bg-bg px-5 font-display transition-colors duration-150 hover:border-ink/30"
              >
                {commander.cta}
              </Link>
            </div>

            <div
              id="gesto-panel"
              role="tabpanel"
              aria-labelledby={`gesto-${active.id}`}
              className="grid min-h-[380px] rounded-xl bg-surface p-6 sm:p-10"
            >
              {/* Todos los gestos van apilados en la misma celda: el panel mide siempre lo del más alto
                  (no cambia de tamaño ni mueve la sección fijada) y el cambio es un fundido cruzado. */}
              {steps.map((step, index) => {
                const selected = step.id === activeId;
                const direction = index < activeIndex ? -1 : 1;
                return (
                  <motion.div
                    key={step.id}
                    aria-hidden={!selected}
                    initial={false}
                    animate={
                      selected
                        ? { opacity: 1, y: 0, filter: "blur(0px)" }
                        : { opacity: 0, y: reduce ? 0 : 10 * direction, filter: reduce ? "blur(0px)" : "blur(4px)" }
                    }
                    transition={{ duration: reduce ? 0 : 0.4, ease: [0.23, 1, 0.32, 1] }}
                    className={cn("[grid-area:1/1]", !selected && "pointer-events-none")}
                  >
                    <p className="text-sm text-muted">{commander.typed}</p>
                    <p className="mt-2 font-mono text-[15px] text-ink">{step.input}</p>
                    <div className="my-7 h-px bg-line" />
                    <p className="text-sm text-muted">{commander.result}</p>
                    <div className="mt-4">
                      <Result step={step} />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
