import { useEffect } from "react";
import { ReactLenis, useLenis } from "lenis/react";

function AnchorScroll() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;

    function onClick(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const origin = event.target instanceof Element ? event.target : event.target.parentElement;
      const link = origin?.closest("a[href]");
      if (!link) return;

      const url = new URL(link.href, window.location.href);
      const samePage =
        url.origin === window.location.origin &&
        url.pathname === window.location.pathname &&
        url.hash;
      if (!samePage) return;

      const node = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!node) return;

      event.preventDefault();
      if (window.location.hash !== url.hash) {
        history.pushState(null, "", url.hash);
      }
      lenis.scrollTo(node);
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [lenis]);

  return null;
}

export function SmoothScroll({ children }) {
  return (
    <ReactLenis
      root
      options={{
        autoRaf: true,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
      }}
    >
      <AnchorScroll />
      {children}
    </ReactLenis>
  );
}
