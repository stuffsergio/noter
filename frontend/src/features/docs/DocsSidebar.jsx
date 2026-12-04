import { Link } from "react-router-dom";
import { docsPages, docsUpcoming } from "@/content/docs";
import { cn } from "@/lib/cn";

export function DocsNav({ current }) {
  return (
    <nav className="mt-3 flex flex-col gap-1">
      {docsPages.map((item) => (
        <Link
          key={item.slug}
          to={`/docs/${item.slug}`}
          className={cn(
            "rounded-md px-3 py-2 text-sm",
            item.slug === current ? "bg-line/70 text-ink" : "text-muted hover:text-ink",
          )}
          aria-current={item.slug === current ? "page" : undefined}
        >
          {item.title}
        </Link>
      ))}
      {docsUpcoming.map((item) => (
        <span key={item.title} className="px-3 py-2 text-sm text-muted">
          {item.title}
        </span>
      ))}
    </nav>
  );
}
