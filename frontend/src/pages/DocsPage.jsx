import { useEffect, useMemo } from "react";
import { useLocation, useNavigationType, useParams } from "react-router-dom";
import { useLenis } from "lenis/react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { docsCopy, findDoc } from "@/content/docs";
import { DocsMarkdown } from "@/features/docs/DocsContent";
import { DocsPager } from "@/features/docs/DocsPager";
import { DocsNav } from "@/features/docs/DocsSidebar";
import { DocsToc } from "@/features/docs/DocsToc";
import { docHeadings, splitDoc } from "@/features/docs/parse";
import { cn } from "@/lib/cn";
import NotFoundPage from "./NotFoundPage";

const SIDE = "lg:top-28 lg:h-[calc(100svh-8rem)]";

// Al entrar en una página de docs (desde la landing o con Anterior / Siguiente) se empieza arriba, o en
// el apartado del enlace (#…). Al recargar o volver atrás se respeta la posición del navegador.
function useArrival(slug) {
  const lenis = useLenis();
  const { hash } = useLocation();
  const navigation = useNavigationType();

  useEffect(() => {
    if (!lenis || navigation === "POP") return undefined;
    const frame = requestAnimationFrame(() => {
      lenis.resize(); // la página nueva puede ser más alta que la anterior: Lenis aún no lo sabe
      const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      lenis.scrollTo(target ?? 0, { immediate: true, force: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [lenis, slug, hash, navigation]);
}

// Tres columnas en pantallas anchas: índice, página y "En esta página". En lg el tercer bloque se oculta,
// y en móvil el índice pasa a ser un desplegable encima de la página.
export default function DocsPage() {
  const { slug = "introduccion" } = useParams();
  const page = findDoc(slug);
  const doc = useMemo(() => (page ? splitDoc(page.body) : null), [page]);
  const headings = useMemo(() => (doc ? docHeadings(doc.rest) : []), [doc]);
  useArrival(slug);

  if (!page) return <NotFoundPage />;

  return (
    <>
      <Navbar />
      <div className="mx-auto grid max-w-6xl gap-x-14 px-5 pt-28 pb-28 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:pt-36 xl:grid-cols-[13rem_minmax(0,1fr)_11rem]">
        {/* Las dos columnas laterales son sticky con el mismo tope y la misma altura (SIDE): así se quedan
            alineadas y, al final de la página, dejan de estar fijas a la vez. */}
        <aside className={cn("lg:sticky lg:self-start lg:overflow-y-auto", SIDE)}>
          <details key={page.slug} className="group rounded-lg bg-surface lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="font-display">{docsCopy.index}</span>
              <span className="truncate text-[15px] text-muted">{page.title}</span>
            </summary>
            <div className="px-1 pt-1 pb-3">
              <DocsNav current={page.slug} />
            </div>
          </details>
          <div className="hidden lg:block">
            <DocsNav current={page.slug} />
          </div>
        </aside>

        <main className="mt-12 min-w-0 lg:mt-0">
          <article className="docs max-w-[42rem]">
            <h1 className="font-display text-[2.5rem] leading-[1.05] tracking-[-0.03em] text-balance text-ink md:text-[3.25rem]">
              {doc.title}
            </h1>
            {doc.lead ? (
              <p className="docs-lead">
                <DocsMarkdown inline>{doc.lead}</DocsMarkdown>
              </p>
            ) : null}
            <div className="docs-body">
              <DocsMarkdown>{doc.rest}</DocsMarkdown>
            </div>
          </article>
          <DocsPager current={page.slug} />
        </main>

        <aside className={cn("hidden xl:sticky xl:block xl:self-start", SIDE)}>
          <DocsToc key={page.slug} headings={headings} />
        </aside>
      </div>
      <Footer />
    </>
  );
}
