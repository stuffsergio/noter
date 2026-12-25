/*
  IconFileEdit: Edit file. An animated icon by PixilUI.
  Generated from the locked file icons/svg/file-edit.svg; regenerate it, never edit it by hand.

  The parent sets everything: hover or focus-visible on a button, link, [role=button] or [data-pxi] plays
  the hover move.
  --pxi-stroke sets the stroke width (1.5). Reduced motion shows the end shapes without moving, and so does
  the still prop.
*/
import { forwardRef } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-file-edit{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-file-edit *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-edit .e{animation:pxi-file-edit-e .9s}@keyframes pxi-file-edit-e{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}20%{transform:translate(-5.4px,-1.2px);animation-timing-function:cubic-bezier(.45,0,.2,1)}27%{transform:translate(-5.4px,-2.8px);animation-timing-function:cubic-bezier(.45,0,.2,1)}32%{transform:translate(-5.2px,-2.9px) rotate(-4deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}40%{transform:translate(-4px,-2.6px) rotate(5deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}48%{transform:translate(-2.8px,-2.9px) rotate(-4deg);animation-timing-function:cubic-bezier(.45,0,.2,1)}58%{transform:translate(-1px,-2.8px) rotate(3deg);animation-timing-function:cubic-bezier(.23,1,.32,1)}80%{transform:translateY(.3px)}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-edit .l{animation:pxi-file-edit-l .9s}@keyframes pxi-file-edit-l{0%,0%{stroke-dashoffset:0;opacity:1;animation-timing-function:cubic-bezier(.55,0,1,.45)}16%{stroke-dashoffset:-1;opacity:1}16.1%,26%{stroke-dashoffset:1;opacity:0;animation-timing-function:linear}27%{opacity:1}60%{stroke-dashoffset:0;opacity:1}}}.pxi-file-edit [pathLength]{stroke-dasharray:1}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

/** Edit file: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconFileEdit = forwardRef(function IconFileEdit({ size, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-file-edit" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-file-edit ${className}` : "pxi pxi-file-edit"}
      >
        <path d="M11 21.5L8.5 21.5A4.25 4.25 0 0 1 4.25 17.25L4.25 6.75A4.25 4.25 0 0 1 8.5 2.5L12.75 2.5A1.2 1.2 0 0 1 13.6 2.85L19.4 8.65A1.2 1.2 0 0 1 19.75 9.5L19.75 10.75M13.25 2.75L13.25 7A2 2 0 0 0 15.25 9L19.5 9" />
        <path className="l" pathLength="1" d="M8 17.5H12.5" />
        <path className="e" d="M19.36 12.08A1.4 1.4 0 0 1 21.34 12.08L21.92 12.66A1.4 1.4 0 0 1 21.92 14.64L17.22 19.33A0.5 0.5 0 0 1 17 19.46L14.43 20.19A0.5 0.5 0 0 1 13.81 19.57L14.54 17A0.5 0.5 0 0 1 14.67 16.78Z" />
      </svg>
    </>
  );
});
