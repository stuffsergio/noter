import { Link } from "react-router-dom";
import { docsCopy, docsPages } from "@/content/docs";
import { cn } from "@/lib/cn";

const CARD = "group block rounded-lg bg-surface px-5 py-4 transition-colors duration-200 hover:bg-line/70";

// Anterior / Siguiente al final de cada página, en el orden de `docsPages`.
export function DocsPager({ current }) {
  const index = docsPages.findIndex((page) => page.slug === current);
  const previous = docsPages[index - 1];
  const next = docsPages[index + 1];

  return (
    <nav aria-label="Más páginas" className="mt-20 grid max-w-[42rem] gap-3 sm:grid-cols-2">
      {previous ? (
        <Link to={`/docs/${previous.slug}`} rel="prev" className={CARD}>
          <span className="block text-sm text-muted">{docsCopy.previous}</span>
          <span className="mt-1 block font-display text-[17px] text-ink">{previous.title}</span>
        </Link>
      ) : null}
      {next ? (
        <Link to={`/docs/${next.slug}`} rel="next" className={cn(CARD, "text-right sm:col-start-2")}>
          <span className="block text-sm text-muted">{docsCopy.next}</span>
          <span className="mt-1 block font-display text-[17px] text-ink">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}
