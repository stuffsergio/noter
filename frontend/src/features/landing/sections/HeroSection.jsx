import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll } from "motion/react";
import { Link } from "react-router-dom";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";
import { EditorMock } from "../EditorMock";
import { sceneAt } from "../editorStory";

// Hero con demo guiada por scroll. La sección es alta (TRACK) y el hero se queda fijo (sticky) mientras
// se recorre. Con el avance p (0..1) de ese recorrido:
//   1. Salida (ENTER): la ventana del editor se inclina hacia atrás desde su borde superior, sube al centro
//      de la pantalla y se endereza; el hero se difumina detrás (como la barra de Apple: saturate + blur).
//   2. Demo (DEMO): la ventana se queda en el centro y el editor se usa de verdad (editorStory.js),
//      con una leyenda por escena debajo.
//   3. Vuelta (LEAVE): la ventana vuelve a su hueco en el hero subiendo, con una leve inclinación, y el
//      desenfoque se va. Para que la vuelta sea hacia arriba, el hero se desplaza hacia arriba durante la
//      animación (como si la página hiciera scroll): al acabar, el título ya ha salido por arriba y la
//      ventana queda encajada en su sitio. Después la página sigue con normalidad.
// Con prefers-reduced-motion no hay recorrido: el hero se ve como siempre, con la ventana quieta.

const TRACK = "h-[520vh]";
const ENTER = [0.03, 0.24];
const DEMO = [0.27, 0.84];
const LEAVE = [0.86, 0.99];
const LEAN = 12; // grados que se inclina al salir
const SETTLE_LEAN = 8; // grados que se inclina al volver a su sitio
const SETTLE_ABOVE = 120; // px por encima del centro donde acaba la ventana

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const easeOut = (x) => 1 - (1 - x) ** 3;
const easeInOut = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

export function HeroSection() {
  const { hero, demo } = landing;
  const reduce = useReducedMotion();
  const track = useRef(null);
  const card = useRef(null);
  const slot = useRef(null);
  const frame = useRef(null);
  const metrics = useRef(null);

  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const rotateX = useMotionValue(0);
  const heroY = useMotionValue(0);
  const heroFade = useMotionValue(1);
  const veil = useMotionValue(0);
  const lead = useMotionValue(1);
  const caption = useMotionValue(0);
  const story = useMotionValue(0);
  const [scene, setScene] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (reduce) return undefined;

    const update = (p) => {
      const m = metrics.current;
      if (!m) return;
      const lean = easeOut(seg(p, ENTER[0], 0.11)) * (1 - easeInOut(seg(p, 0.11, ENTER[1])));
      const rise = easeInOut(seg(p, ENTER[0] + 0.02, ENTER[1]));
      const settle = easeInOut(seg(p, LEAVE[0], LEAVE[1]));
      // Desplazamiento del hero hacia arriba: la mayor parte al salir la ventana, el resto al volver.
      const shift = m.lift * (0.6 * easeInOut(seg(p, ENTER[0], ENTER[1])) + 0.4 * settle);
      heroY.set(-shift);
      // El título y el formulario se desvanecen al volver, por si en pantallas bajas no llegan a salir del todo.
      heroFade.set(1 - settle);
      rotateX.set(LEAN * lean + SETTLE_LEAN * Math.sin(Math.PI * settle));
      // La ventana va dentro del hueco, que se mueve con el hero: se compensa `shift` para que siga
      // centrada. Al volver (settle) va en línea recta del centro (dy) a su hueco (-lift), siempre hacia
      // arriba; al final shift = lift, así que su desplazamiento propio es 0.
      y.set(m.dy * rise * (1 - settle) - m.lift * settle + shift);
      scale.set(1 + (m.scale - 1) * rise * (1 - settle));
      const blur = easeOut(seg(p, ENTER[0], 0.2)) * (1 - easeInOut(seg(p, LEAVE[0] + 0.02, LEAVE[1])));
      veil.set(blur);
      lead.set(1 - 0.04 * blur);
      caption.set(Math.min(seg(p, ENTER[1] - 0.02, DEMO[0]), 1 - seg(p, DEMO[1], LEAVE[0] + 0.01)));
      const t = seg(p, DEMO[0], DEMO[1]);
      story.set(t);
      setScene(sceneAt(demo, t));
      setStarted(p > ENTER[0]);
    };

    // Medidas para centrar la ventana: dónde empieza (su hueco en el hero) y cuánto puede crecer.
    const measure = () => {
      const box = card.current.getBoundingClientRect();
      // offsetTop no cambia con los transforms: posición de la ventana en reposo dentro del hero.
      const start = slot.current.offsetTop + frame.current.offsetTop;
      const height = frame.current.offsetHeight;
      const width = frame.current.offsetWidth;
      const room = box.height - 150; // aire arriba y abajo, y sitio para la leyenda
      const k = Math.min(1.06, room / height, (box.width - 32) / width);
      // Escala desde el borde inferior: el centro final queda un poco por encima del centro del hero.
      const dy = box.height / 2 - 28 + (height * k) / 2 - (start + height);
      // Cuánto sube el hero: lo justo para que el hueco acabe SETTLE_ABOVE px por encima de la posición
      // centrada (así la ventana vuelve subiendo), sin que se salga por arriba.
      const lift = Math.max(-dy, Math.min(-dy + SETTLE_ABOVE, start - 32));
      metrics.current = { dy, lift, scale: k };
      update(scrollYProgress.get());
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card.current);
    observer.observe(frame.current);
    const unsubscribe = scrollYProgress.on("change", update);
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [reduce, demo, scrollYProgress, y, scale, rotateX, heroY, heroFade, veil, lead, caption, story]);

  return (
    <section id="inicio" ref={track} className={cn(!reduce && TRACK)}>
      <div className={cn("p-2 sm:p-3", !reduce && "sticky top-0 h-svh")}>
        <div
          ref={card}
          className={cn(
            "relative isolate flex flex-col overflow-hidden rounded-xl",
            reduce ? "min-h-[calc(100svh-1rem)] sm:min-h-[calc(100svh-1.5rem)]" : "h-full",
          )}
        >
          <img
            src="/images/flores.webp"
            alt=""
            fetchPriority="high"
            className="absolute inset-0 -z-10 size-full object-cover object-[50%_30%]"
          />
          {/* Velo lavanda arriba para que el texto se lea sobre el cielo */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(170,178,226,0.92)_0%,rgba(170,178,226,0.55)_38%,rgba(170,178,226,0)_70%)]"
          />

          {/* Desenfoque del fondo durante la demo, al estilo de la barra de Apple */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: veil }}
            className="pointer-events-none absolute inset-0 z-10 bg-bg/35 backdrop-blur-[20px] backdrop-saturate-[1.8]"
          />

          <div className="@container mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-5 pt-28 text-center sm:pt-32">
            <motion.div style={{ y: heroY, scale: lead, opacity: heroFade }} className="flex w-full origin-top flex-col items-center">
              <h1 className="max-w-full font-display text-[clamp(2.25rem,9.5cqi,4.75rem)] leading-[1.02] tracking-[-0.035em] whitespace-nowrap text-ink">
                {hero.title.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </h1>
              <p className="mt-4 max-w-md text-[17px] leading-relaxed text-ink/70">{hero.copy}</p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                <Link
                  to="/entrar"
                  className="inline-flex h-12 items-center rounded-full bg-accent px-5 font-sans text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),inset_0_8px_24px_-4px_rgba(255,255,255,0.16),0_4px_10px_-4px_rgba(42,67,141,0.5)] transition-opacity duration-150 hover:opacity-90"
                >
                  {hero.enter}
                </Link>
                <Link
                  to="/registro"
                  className="inline-flex h-12 items-center rounded-full bg-bg/80 px-5 font-sans text-ink shadow-[inset_0_0_0_1px_rgba(5,5,5,0.08)] transition-colors duration-150 hover:bg-bg"
                >
                  {hero.register}
                </Link>
              </div>
            </motion.div>

            {/* Hueco de la ventana: la ventana parte de aquí y vuelve aquí al subir el scroll. */}
            <motion.div ref={slot} style={{ y: heroY }} className="relative z-20 mt-12 w-full flex-1 sm:mt-14">
              <motion.div
                ref={frame}
                style={{ y, scale, rotateX, transformPerspective: 1400, transformOrigin: "50% 100%" }}
                className="pointer-events-none absolute inset-x-0 top-6 mx-auto max-w-4xl will-change-transform"
              >
                <EditorMock progress={reduce ? undefined : story} skipIntro={started} />
                {!reduce && (
                  <motion.p
                    style={{ opacity: caption }}
                    className="absolute inset-x-0 top-full mt-6 text-center font-display text-[17px] text-ink/70"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={scene}
                        initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                        className="inline-block"
                      >
                        {demo.scenes[scene]}
                      </motion.span>
                    </AnimatePresence>
                  </motion.p>
                )}
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
