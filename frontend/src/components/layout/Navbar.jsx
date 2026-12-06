import { useCallback, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLenis } from "lenis/react";
import { motion, useReducedMotion } from "motion/react";
import { CloseIcon, GithubIcon, MenuIcon } from "@/components/icons/Icons";
import { githubUrl, landing } from "@/content/landing";
import { scrollToWaitlist } from "@/features/landing/scroll";
import { cn } from "@/lib/cn";

const TOP_REVEAL = 48;

// Fuera de la landing (por ejemplo en /docs), los enlaces a secciones (#features) apuntan a la landing.
function useNavTargets() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onLanding = pathname === "/";
  return {
    onLanding,
    href: (href) => (href.startsWith("#") && !onLanding ? `/${href}` : href),
    isCurrent: (href) => href.startsWith("/") && href.length > 1 && pathname.startsWith(href),
    // En la landing baja al formulario; desde otra página vuelve a la landing y lo enfoca allí.
    joinWaitlist: () => (onLanding ? scrollToWaitlist() : navigate("/", { state: { waitlist: true } })),
  };
}

function NavLink({ href, className, children, ...props }) {
  return href.startsWith("/") ? (
    <Link to={href} className={className} {...props}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className} {...props}>
      {children}
    </a>
  );
}

// Superficie de la barra y del menú móvil: blanco translúcido, desenfoque y sombra en tres capas.
const SURFACE =
  "bg-bg/88 backdrop-blur-[12px] shadow-[0_1px_2px_rgba(5,5,5,0.08),0_4px_16px_rgba(5,5,5,0.07),0_16px_56px_rgba(5,5,5,0.07)]";
const LINK = "relative z-10 block rounded-full px-3 py-2 text-[15px] text-ink/75 transition-colors duration-200 hover:text-ink";
// Botones con una luz interior sutil, como los de todesktop.com.
const BUTTON =
  "inline-flex h-10 items-center gap-2 rounded-full px-4 font-display text-[15px] whitespace-nowrap transition-[opacity,background-color] duration-150";
const SECONDARY = cn(
  BUTTON,
  "bg-bg text-ink shadow-[inset_0_0_0_1px_rgba(5,5,5,0.08),0_1px_2px_rgba(5,5,5,0.06)] hover:bg-surface",
);
const PRIMARY = cn(
  BUTTON,
  "bg-accent text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),inset_0_8px_24px_-4px_rgba(255,255,255,0.16),0_4px_10px_-4px_rgba(42,67,141,0.5)] hover:opacity-90",
);

// Logo con una ola: al entrar el ratón, cada letra da un minisalto de izquierda a derecha, una sola vez.
// Si el ratón se queda encima no se repite; vuelve a ocurrir al salir y entrar de nuevo. Cada entrada
// cambia la `key` de las letras para reiniciar la animación CSS (letter-hop en index.css).
const LOGO = "noter";
const HOP_STEP_MS = 55; // retraso entre letras

function Logo() {
  const [wave, setWave] = useState(0);
  const { onLanding } = useNavTargets();
  return (
    <NavLink
      href={onLanding ? "#inicio" : "/"}
      aria-label={LOGO}
      onPointerEnter={() => setWave((count) => count + 1)}
      className="font-display text-[19px] tracking-tight text-ink"
    >
      {[...LOGO].map((letter, index) => (
        <span
          key={`${wave}-${index}`}
          aria-hidden="true"
          style={wave ? { animationDelay: `${index * HOP_STEP_MS}ms` } : undefined}
          className={cn(
            "inline-block",
            wave > 0 && "animate-[letter-hop_480ms_cubic-bezier(0.33,1,0.68,1)_both] motion-reduce:animate-none",
          )}
        >
          {letter}
        </span>
      ))}
    </NavLink>
  );
}

// Enlaces con un único fondo que se desliza bajo el enlace señalado, como en todesktop.com: al pasar de un
// enlace a otro se mueve y cambia de ancho; al salir del menú se desvanece. Si aparece desde fuera, se
// coloca en su sitio sin deslizarse y solo hace el fundido. También sigue al foco del teclado.
const SLIDE = { type: "spring", duration: 0.35, bounce: 0.1 };

function NavLinks() {
  const reduce = useReducedMotion();
  const targets = useNavTargets();
  const list = useRef(null);
  const [pill, setPill] = useState(null); // { x, width, visible, instant }

  const show = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const parent = list.current.getBoundingClientRect();
    setPill((current) => ({
      x: box.left - parent.left,
      width: box.width,
      visible: true,
      instant: !current?.visible,
    }));
  };
  const hide = () => setPill((current) => (current ? { ...current, visible: false } : current));

  return (
    <ul ref={list} onPointerLeave={hide} className="relative hidden flex-1 items-center gap-0.5 md:flex">
      {pill && (
        <motion.li
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ x: pill.x, width: pill.width, opacity: pill.visible ? 1 : 0 }}
          transition={{
            x: pill.instant || reduce ? { duration: 0 } : SLIDE,
            width: pill.instant || reduce ? { duration: 0 } : SLIDE,
            opacity: { duration: 0.2 },
          }}
          className="pointer-events-none absolute top-0 left-0 h-full rounded-full bg-ink/[0.07]"
        />
      )}
      {landing.nav.links.map((link) => {
        const current = targets.isCurrent(link.href);
        return (
          <li key={link.href}>
            <NavLink
              href={targets.href(link.href)}
              aria-current={current ? "page" : undefined}
              className={cn(LINK, current && "text-ink")}
              onPointerEnter={show}
              onFocus={show}
              onBlur={hide}
            >
              {link.label}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const openRef = useRef(false);
  const hiddenRef = useRef(false);
  const targets = useNavTargets();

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
        "fixed inset-x-0 top-4 z-40 px-4 transition-transform duration-300 ease-out motion-reduce:transition-none",
        hidden && "pointer-events-none -translate-y-[calc(100%+1.25rem)]",
      )}
    >
      {/* Barra flotante al estilo de todesktop.com: píldora blanca translúcida con desenfoque y una sombra
          suave en capas en vez de borde; marca, separador, enlaces y dos botones (secundario y principal). */}
      <nav className={cn("mx-auto flex h-14 max-w-[44rem] items-center gap-2 rounded-full pr-2 pl-5 text-ink", SURFACE)}>
        <Logo />
        <span aria-hidden="true" className="mx-3 hidden h-5 w-px bg-line md:block" />
        <NavLinks />
        <div className="ml-auto flex items-center gap-2">
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className={cn(SECONDARY, "w-10 justify-center px-0 sm:w-auto sm:px-4")}
          >
            <GithubIcon className="size-4" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
          <button type="button" onClick={targets.joinWaitlist} className={cn(PRIMARY, "hidden md:inline-flex")}>
            {landing.nav.cta}
          </button>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-surface md:hidden"
            aria-expanded={open}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setMenuOpen(!open)}
          >
            {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </div>
      </nav>
      <div className={cn("mx-auto mt-2 max-w-[44rem] overflow-hidden rounded-xl text-ink md:hidden", SURFACE, open ? "block" : "hidden")}>
        <ul className="flex flex-col p-2">
          {landing.nav.links.map((link) => (
            <li key={link.href}>
              <NavLink
                href={targets.href(link.href)}
                aria-current={targets.isCurrent(link.href) ? "page" : undefined}
                className="block rounded-lg px-4 py-3 text-ink transition-colors duration-150 hover:bg-surface"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={cn(PRIMARY, "mt-1 h-12 w-full justify-center")}
              onClick={() => {
                setMenuOpen(false);
                targets.joinWaitlist();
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
