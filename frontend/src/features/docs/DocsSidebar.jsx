import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { docsCopy, docsGroups, docsPages, docsUpcoming } from "@/content/docs";
import { cn } from "@/lib/cn";

const SLIDE = { type: "spring", duration: 0.35, bounce: 0.1 };

// Índice de los docs, agrupado. Un único fondo descansa bajo la página actual y se desliza bajo el
// enlace señalado (ratón o teclado), como los enlaces de la navbar; al salir vuelve a la página actual.
export function DocsNav({ current }) {
  const reduce = useReducedMotion();
  const nav = useRef(null);
  const items = useRef({});
  const [hover, setHover] = useState(null);
  const [pill, setPill] = useState(null); // { y, height }
  const target = hover ?? current;

  useLayoutEffect(() => {
    const measure = () => {
      const node = items.current[target];
      setPill(node ? { y: node.offsetTop, height: node.offsetHeight } : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav.current);
    return () => observer.disconnect();
  }, [target]);

  return (
    <nav ref={nav} aria-label="Documentación" onPointerLeave={() => setHover(null)} className="relative">
      {pill && (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ y: pill.y, height: pill.height }}
          transition={reduce ? { duration: 0 } : SLIDE}
          className="pointer-events-none absolute inset-x-0 top-0 rounded-md bg-ink/[0.06]"
        />
      )}
      {docsGroups.map((group) => (
        <div key={group.id} className="mt-7 first:mt-0">
          <p className="px-3 text-[13px] text-muted">{group.title}</p>
          <ul className="mt-1.5 flex flex-col gap-0.5">
            {docsPages
              .filter((page) => page.group === group.id)
              .map((page) => {
                const selected = page.slug === current;
                return (
                  <li key={page.slug}>
                    <Link
                      ref={(node) => {
                        items.current[page.slug] = node;
                      }}
                      to={`/docs/${page.slug}`}
                      aria-current={selected ? "page" : undefined}
                      onPointerEnter={() => setHover(page.slug)}
                      onFocus={() => setHover(page.slug)}
                      onBlur={() => setHover(null)}
                      className={cn(
                        "relative z-10 block rounded-md px-3 py-1.5 text-[15px] transition-colors duration-200",
                        selected ? "text-ink" : "text-ink/60 hover:text-ink",
                      )}
                    >
                      {page.title}
                    </Link>
                  </li>
                );
              })}
            {docsUpcoming
              .filter((page) => page.group === group.id)
              .map((page) => (
                <li key={page.title} className="flex items-center justify-between px-3 py-1.5 text-[15px] text-ink/40">
                  {page.title}
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">{docsCopy.soon}</span>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
