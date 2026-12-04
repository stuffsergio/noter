import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { findDoc } from "@/content/docs";
import { DocsNav } from "@/features/docs/DocsSidebar";
import NotFoundPage from "./NotFoundPage";

export default function DocsPage() {
  const { slug = "introduccion" } = useParams();
  const page = findDoc(slug);
  if (!page) return <NotFoundPage />;

  return (
    <div className="mx-auto grid min-h-dvh max-w-6xl gap-8 px-6 py-10 md:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="md:sticky md:top-8 md:self-start">
        <Link to="/" className="font-display text-lg">
          noter
        </Link>
        <details className="mt-4 rounded-lg border border-line p-3 md:hidden">
          <summary className="cursor-pointer font-display">Índice</summary>
          <DocsNav current={page.slug} />
        </details>
        <div className="mt-6 hidden md:block">
          <p className="font-mono text-xs tracking-wide text-muted">DOCS</p>
          <DocsNav current={page.slug} />
        </div>
      </aside>
      <article className="docs max-w-3xl pb-24">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{page.body}</ReactMarkdown>
      </article>
    </div>
  );
}
