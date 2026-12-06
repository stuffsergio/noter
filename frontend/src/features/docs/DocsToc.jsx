import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring } from "motion/react";
import { docsCopy } from "@/content/docs";
import { cn } from "@/lib/cn";

const READ_LINE = 140; // px desde arriba: el apartado que cruza esta línea es el que se está leyendo
const ROW = 32; // alto de cada enlace
const X = { 2: 1, 3: 19 }; // posición de la línea según el nivel del apartado (## o ###)
const FADE = "linear-gradient(transparent, #000 14px, #000 calc(100% - 14px), transparent)";

// Camino de la línea: pasa por el centro de cada enlace y, si cambia de nivel (## → ###), se curva hacia
// dentro o hacia fuera entre los dos.
function railPath(points, height) {
  const [first] = points;
  let d = `M ${first.x} 0 L ${first.x} ${first.y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const point = points[index];
    if (point.x === previous.x) {
      d += ` L ${point.x} ${point.y}`;
    } else {
      const middle = (previous.y + point.y) / 2;
      d += ` C ${previous.x} ${middle}, ${point.x} ${middle}, ${point.x} ${point.y}`;
    }
  }
  return `${d} L ${points.at(-1).x} ${height}`;
}

// Punto del camino a una altura dada: el camino siempre baja, así que basta una búsqueda binaria.
function xAt(path, y) {
  let low = 0;
  let high = path.getTotalLength();
  for (let step = 0; step < 18; step += 1) {
    const middle = (low + high) / 2;
    if (path.getPointAtLength(middle).y < y) low = middle;
    else high = middle;
  }
  return path.getPointAtLength(high).x;
}

// "En esta página", como en uibrik.com: una línea fina recorre los apartados y un punto viaja por ella
// hasta el que se está leyendo. El tramo ya leído se oscurece con un degradado que acaba en el punto.
export function DocsToc({ headings }) {
  const reduce = useReducedMotion();
  const ids = useId().replace(/[^\w-]/g, "");
  const list = useRef(null);
  const items = useRef([]);
  const path = useRef(null);
  const clip = useRef(null);
  const gradient = useRef(null);
  const placed = useRef(false);
  const [active, setActive] = useState(0);
  const [rail, setRail] = useState(null); // { d, height, points }

  const dotX = useMotionValue(1);
  const dotY = useSpring(0, { stiffness: 260, damping: 32, mass: 0.6 });

  // Lo que depende de la altura del punto: su x sobre el camino, el tramo oscurecido y el degradado.
  const follow = useCallback(
    (y) => {
      if (!path.current) return;
      dotX.set(xAt(path.current, y));
      clip.current?.setAttribute("height", Math.max(0, y));
      gradient.current?.setAttribute("y2", Math.max(1, y));
    },
    [dotX],
  );
  useMotionValueEvent(dotY, "change", follow);

  // Mide los enlaces y dibuja la línea.
  useLayoutEffect(() => {
    if (!headings.length) return undefined;
    const measure = () => {
      const points = headings.map((heading, index) => {
        const node = items.current[index];
        return { x: X[heading.level] ?? X[2], y: node.offsetTop + node.offsetHeight / 2 };
      });
      const height = list.current.offsetHeight;
      setRail({ d: railPath(points, height), height, points });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list.current);
    return () => observer.disconnect();
  }, [headings]);

  // Lleva el punto al apartado activo: la primera vez sin animación.
  useEffect(() => {
    const target = rail?.points[active]?.y;
    if (target === undefined) return;
    if (!placed.current || reduce) {
      placed.current = true;
      dotY.jump(target);
      follow(target);
    } else {
      dotY.set(target);
    }
  }, [rail, active, reduce, dotY, follow]);

  // Apartado que se está leyendo.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = 0;
      headings.forEach((heading, index) => {
        const node = document.getElementById(heading.id);
        if (node && node.getBoundingClientRect().top <= READ_LINE) current = index;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [headings]);

  if (!headings.length) return null;

  return (
    <nav aria-label={docsCopy.onThisPage}>
      <p className="mb-4 text-[13px] text-muted">{docsCopy.onThisPage}</p>
      <div className="relative">
        {rail && (
          <svg
            aria-hidden="true"
            width="27"
            height={rail.height}
            className="absolute top-0 left-0 overflow-visible"
            style={{ maskImage: FADE, WebkitMaskImage: FADE }}
          >
            <defs>
              <linearGradient ref={gradient} id={`${ids}-g`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--color-line)" />
                <stop offset="1" stopColor="var(--color-ink)" />
              </linearGradient>
              <clipPath id={`${ids}-c`}>
                <rect ref={clip} x="-8" y="0" width="35" height="0" />
              </clipPath>
            </defs>
            <path ref={path} d={rail.d} fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-line" />
            <g clipPath={`url(#${ids}-c)`}>
              <path d={rail.d} fill="none" strokeWidth="2" strokeLinecap="round" stroke={`url(#${ids}-g)`} />
            </g>
          </svg>
        )}
        {rail && (
          <motion.span aria-hidden="true" style={{ x: dotX, y: dotY }} className="absolute top-0 left-0">
            <span className="absolute -mt-[3px] -ml-[3px] block size-1.5 rounded-full bg-ink" />
          </motion.span>
        )}
        <ul ref={list}>
          {headings.map((heading, index) => {
            const selected = index === active;
            return (
              <li key={heading.id}>
                <a
                  ref={(node) => {
                    items.current[index] = node;
                  }}
                  href={`#${heading.id}`}
                  aria-current={selected ? "location" : undefined}
                  style={{ height: ROW }}
                  className={cn(
                    "group flex items-center text-sm transition-colors duration-200",
                    heading.level === 3 ? "pl-10" : "pl-5",
                    selected ? "text-ink" : "text-ink/55 hover:text-ink",
                  )}
                >
                  <span className="block min-w-0 truncate transition-transform duration-200 group-hover:translate-x-0.5">
                    {heading.text}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
