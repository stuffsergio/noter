/*
  IconFileCheck: File done. An animated icon by PixilUI.
  Generated from the locked file icons/svg/file-check.svg; regenerate it, never edit it by hand.

  The parent sets everything: hover or focus-visible on a button, link, [role=button] or [data-pxi] plays
  the hover move.
  --pxi-stroke sets the stroke width (1.5). Reduced motion shows the end shapes without moving, and so does
  the still prop.
*/
import { forwardRef } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-file-check{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-file-check *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-check .p{animation:pxi-file-check-p .7s}@keyframes pxi-file-check-p{0%{animation-timing-function:cubic-bezier(.23,1,.32,1)}20%{transform:translateY(-1.1px);animation-timing-function:cubic-bezier(.55,0,1,.45)}42%{transform:translateY(.8px) scale(1.03,.94);animation-timing-function:cubic-bezier(.23,1,.32,1)}66%{transform:scale(.99,1.02)}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-check .f{animation:pxi-file-check-f .7s}@keyframes pxi-file-check-f{0%,34%{transform:none;animation-timing-function:cubic-bezier(.23,1,.32,1)}52%{transform:scale(.7)}78%{transform:scale(1.06)}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-check .c{animation:pxi-file-check-c .7s}@keyframes pxi-file-check-c{0%{stroke-dashoffset:0;animation-timing-function:cubic-bezier(.55,0,1,.45)}20%{stroke-dashoffset:-1;opacity:1}21%,36%{stroke-dashoffset:1;opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}37%{opacity:1}70%{stroke-dashoffset:0}}}.pxi-file-check [pathLength]{stroke-dasharray:1}.pxi-file-check .p{transform-box:view-box;transform-origin:12px 21.5px}.pxi-file-check .f{transform-box:view-box;transform-origin:16.5px 5.75px}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

/** File done: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconFileCheck = forwardRef(function IconFileCheck({ size, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-file-check" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-file-check ${className}` : "pxi pxi-file-check"}
      >
        <g className="p">
          <path d="M4.25 6.75A4.25 4.25 0 0 1 8.5 2.5L12.75 2.5A1.2 1.2 0 0 1 13.6 2.85L19.4 8.65A1.2 1.2 0 0 1 19.75 9.5L19.75 17.25A4.25 4.25 0 0 1 15.5 21.5L8.5 21.5A4.25 4.25 0 0 1 4.25 17.25Z" />
          <path className="f" d="M13.25 2.75L13.25 7A2 2 0 0 0 15.25 9L19.5 9" />
          <path className="c" pathLength="1" d="M8.3 15.1L10.68 17.39A0.3 0.3 0 0 0 11.11 17.38L15.7 12.4" />
        </g>
      </svg>
    </>
  );
});
