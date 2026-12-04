import { Link } from "react-router-dom";
import { githubUrl, landing } from "@/content/landing";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line px-6 py-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-display text-lg">noter</p>
        <nav className="flex gap-5 text-sm">
          <Link to="/docs" className="text-muted hover:text-ink">
            Docs
          </Link>
          <a href={githubUrl} target="_blank" rel="noreferrer" className="text-muted hover:text-ink">
            GitHub
          </a>
        </nav>
        <p className="font-mono text-sm text-muted">
          {landing.footer.note} · {year}
        </p>
      </div>
    </footer>
  );
}
