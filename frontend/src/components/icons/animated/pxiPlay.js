const PXI_PLAY_MS = 950;

function restartPxiDescendants(root) {
  root.querySelectorAll(".pxi *").forEach((node) => {
    if (!(node instanceof Element)) return;
    const { animationName } = getComputedStyle(node);
    if (!animationName || animationName === "none") return;
    node.style.setProperty("animation", "none", "important");
    void node.getBoundingClientRect();
    node.style.removeProperty("animation");
  });
}

/** Dispara la animación PixilUI al clic o toque (atributo data-pxi-play + reinicio JS de keyframes). */
export function playPxiAnimation(root) {
  if (!(root instanceof HTMLElement)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  restartPxiDescendants(root);

  root.removeAttribute("data-pxi-play");
  void root.offsetWidth;
  root.setAttribute("data-pxi-play", "");
  window.setTimeout(() => root.removeAttribute("data-pxi-play"), PXI_PLAY_MS);
}

/** Combina el manejador del clic con la animación PixilUI del contenedor interactivo. */
export function withPxiClick(handler) {
  return (event) => {
    playPxiAnimation(event.currentTarget);
    handler?.(event);
  };
}