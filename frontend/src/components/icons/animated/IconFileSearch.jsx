/*
  IconFileSearch: Search file. An animated icon by PixilUI.
  Generated from the locked file icons/svg/file-search.svg; regenerate it, never edit it by hand.

  The parent sets everything: hover or focus-visible on a button, link, [role=button] or [data-pxi] plays
  the hover move.
  --pxi-stroke sets the stroke width (1.5). Reduced motion shows the end shapes without moving, and so does
  the still prop.
*/
import { forwardRef } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-file-search{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-file-search *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-search .l{animation:pxi-file-search-l .95s}@keyframes pxi-file-search-l{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}20%{transform:translate(-6px,-4.6px);animation-timing-function:cubic-bezier(.45,0,.2,1)}38%{transform:translate(-2.6px,-4px);animation-timing-function:cubic-bezier(.45,0,.2,1)}54%{transform:translate(-7px,-.6px);animation-timing-function:cubic-bezier(.45,0,.2,1)}78%{transform:translate(.7px,.6px);animation-timing-function:cubic-bezier(.23,1,.32,1)}92%{transform:none}}}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

/** Search file: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconFileSearch = forwardRef(function IconFileSearch({ size, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-file-search" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-file-search ${className}` : "pxi pxi-file-search"}
      >
        <path d="M10.5 21.5L8.5 21.5A4.25 4.25 0 0 1 4.25 17.25L4.25 6.75A4.25 4.25 0 0 1 8.5 2.5L12.75 2.5A1.2 1.2 0 0 1 13.6 2.85L19.4 8.65A1.2 1.2 0 0 1 19.75 9.5L19.75 11.25M13.25 2.75L13.25 7A2 2 0 0 0 15.25 9L19.5 9" />
        <path className="l" d="M12.8 16.4a3.6 3.6 0 1 1 7.2 0a3.6 3.6 0 1 1 -7.2 0ZM18.99 18.99L21.39 21.39" />
      </svg>
    </>
  );
});
