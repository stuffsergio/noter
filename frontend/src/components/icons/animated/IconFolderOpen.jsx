/*
  IconFolderOpen: Open folder. An animated icon by PixilUI.
  Generated from the locked file icons/svg/folder-open.svg; regenerate it, never edit it by hand.

  The parent sets everything: hover or focus-visible on a button, link, [role=button] or [data-pxi] plays
  the hover move.
  --pxi-stroke sets the stroke width (1.5). Reduced motion shows the end shapes without moving, and so does
  the still prop.
*/
import { forwardRef } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-folder-open{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-folder-open *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-folder-open .k{animation:pxi-folder-open-k .75s}@keyframes pxi-folder-open-k{0%{animation-timing-function:cubic-bezier(.55,0,1,.45)}24%{transform:skewX(17deg) scaleY(1.24)}34%{transform:skewX(17deg) scaleY(1.24);animation-timing-function:cubic-bezier(.23,1,.32,1)}62%{transform:skewX(-13deg) scaleY(.8)}82%{transform:skewX(3deg) scaleY(1.04)}}}.pxi-folder-open .k{transform-box:view-box;transform-origin:11px 20px}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

/** Open folder: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconFolderOpen = forwardRef(function IconFolderOpen({ size, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-folder-open" precedence="pixilui-icons">
        {css}
      </style>
      {still && (
        <style href="pxi-still" precedence="pixilui-icons">
          {stillCss}
        </style>
      )}
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        {...(size ? { width: size, height: size } : {})}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={named ? undefined : true}
        role={named ? "img" : undefined}
        {...props}
        data-pxi-still={still ? "" : undefined}
        className={className ? `pxi pxi-folder-open ${className}` : "pxi pxi-folder-open"}
      >
        <path d="M3.3 19.1A3.6 3.6 0 0 1 2.4 16.8V7.1A3.1 3.1 0 0 1 5.5 4H8.3A2.4 2.4 0 0 1 10.1 4.8L11.4 6.3A2.4 2.4 0 0 0 13.2 7.1H16.4A3.1 3.1 0 0 1 19.4 10.1" />
        <g className="k">
          <path d="M5.97 11.55A2.2 2.2 0 0 1 8.04 10.1L19.87 10.1A2 2 0 0 1 21.76 12.77L19.81 18.27A2.6 2.6 0 0 1 17.36 20L5.18 20A1.6 1.6 0 0 1 3.68 17.85Z" />
        </g>
      </svg>
    </>
  );
});
