import { useState } from "react";
import { Link } from "react-router-dom";
import { CloseIcon, GithubIcon, MenuIcon } from "@/components/icons/Icons";
import { githubUrl, landing } from "@/content/landing";
import { scrollToWaitlist } from "@/features/landing/scroll";
import { cn } from "@/lib/cn";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-4 z-40 px-4">
      <nav className="mx-auto flex h-14 max-w-3xl items-center justify-between rounded-full border border-line bg-bg/80 px-3 shadow-sm backdrop-blur-md">
        <a href="#inicio" className="px-3 font-display text-lg tracking-tight">
          noter
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {landing.nav.links.map((link) => (
            <li key={link.href}>
              {link.href.startsWith("/") ? (
                <Link to={link.href} className="rounded-full px-3 py-2 text-sm text-muted hover:text-ink">
                  {link.label}
                </Link>
              ) : (
                <a href={link.href} className="rounded-full px-3 py-2 text-sm text-muted hover:text-ink">
                  {link.label}
                </a>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="grid size-9 place-items-center rounded-full text-ink hover:bg-line/70"
          >
            <GithubIcon className="size-4" />
          </a>
          <button
            type="button"
            onClick={scrollToWaitlist}
            className="hidden h-9 rounded-full bg-accent px-4 font-display text-sm text-white md:inline-flex md:items-center"
          >
            {landing.nav.cta}
          </button>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full md:hidden"
            aria-expanded={open}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </div>
      </nav>
      <div
        className={cn(
          "mx-auto mt-2 max-w-3xl overflow-hidden rounded-lg border border-line bg-bg shadow-sm md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <ul className="flex flex-col p-2">
          {landing.nav.links.map((link) => (
            <li key={link.href}>
              {link.href.startsWith("/") ? (
                <Link
                  to={link.href}
                  className="block rounded-md px-3 py-3"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  href={link.href}
                  className="block rounded-md px-3 py-3"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </a>
              )}
            </li>
          ))}
          <li>
            <button
              type="button"
              className="mt-1 h-11 w-full rounded-full bg-accent font-display text-white"
              onClick={() => {
                setOpen(false);
                scrollToWaitlist();
              }}
            >
              {landing.nav.cta}
            </button>
          </li>
        </ul>
      </div>
    </header>
  );
}
