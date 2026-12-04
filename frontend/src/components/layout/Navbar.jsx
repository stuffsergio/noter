import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLenis } from "lenis/react";
import { CloseIcon, GithubIcon, MenuIcon } from "@/components/icons/Icons";
import { githubUrl, landing } from "@/content/landing";
import { scrollToWaitlist } from "@/features/landing/scroll";
import { cn } from "@/lib/cn";

const TOP_REVEAL = 48;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const openRef = useRef(false);
  const hiddenRef = useRef(false);

  const setMenuOpen = useCallback((next) => {
    openRef.current = next;
    setOpen(next);
  }, []);

  const setHiddenState = useCallback((next) => {
    if (hiddenRef.current === next) return;
    hiddenRef.current = next;
    setHidden(next);
  }, []);

  const onLenisScroll = useCallback(
    (lenis) => {
      if (lenis.scroll <= TOP_REVEAL || openRef.current) {
        setHiddenState(false);
        return;
      }
      if (lenis.direction === 1) setHiddenState(true);
      else if (lenis.direction === -1) setHiddenState(false);
    },
    [setHiddenState],
  );

  useLenis(onLenisScroll);

  return (
    <header
      inert={hidden || undefined}
      className={cn(
        "fixed inset-x-0 top-4 z-40 px-4 transition-transform duration-200 ease-out motion-reduce:transition-none",
        hidden && "pointer-events-none -translate-y-[calc(100%+1.25rem)]",
      )}
    >
      <nav className="mx-auto flex h-11 max-w-3xl items-center justify-between rounded-full border border-line bg-white px-1.5 text-ink shadow-sm">
        <a href="#inicio" className="px-2 font-display text-lg tracking-tight text-ink">
          noter
        </a>
        <ul className="hidden items-center md:flex">
          {landing.nav.links.map((link) => (
            <li key={link.href}>
              {link.href.startsWith("/") ? (
                <Link to={link.href} className="rounded-full px-2 py-1 text-sm text-ink hover:bg-line">
                  {link.label}
                </Link>
              ) : (
                <a href={link.href} className="rounded-full px-2 py-1 text-sm text-ink hover:bg-line">
                  {link.label}
                </a>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center">
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="grid size-9 place-items-center rounded-full text-ink hover:bg-line"
          >
            <GithubIcon className="size-4" />
          </a>
          <button
            type="button"
            onClick={scrollToWaitlist}
            className="hidden h-9 rounded-full bg-accent px-3.5 font-display text-sm text-white md:inline-flex md:items-center"
          >
            {landing.nav.cta}
          </button>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full text-ink md:hidden"
            aria-expanded={open}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setMenuOpen(!open)}
          >
            {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </div>
      </nav>
      <div
        className={cn(
          "mx-auto mt-2 max-w-3xl overflow-hidden rounded-lg border border-line bg-white text-ink shadow-sm md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <ul className="flex flex-col p-2">
          {landing.nav.links.map((link) => (
            <li key={link.href}>
              {link.href.startsWith("/") ? (
                <Link
                  to={link.href}
                  className="block rounded-md px-3 py-3 text-ink"
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  href={link.href}
                  className="block rounded-md px-3 py-3 text-ink"
                  onClick={() => setMenuOpen(false)}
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
                setMenuOpen(false);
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
