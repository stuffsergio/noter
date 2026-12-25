/*
  IconFileCopy: Copy file. An animated icon by PixilUI.
  Generated from the locked file icons/svg/file-copy.svg; regenerate it, never edit it by hand.

  The parent sets everything: hover or focus-visible on a button, link, [role=button] or [data-pxi] plays
  the hover move.
  --pxi-stroke sets the stroke width (1.5). Reduced motion shows the end shapes without moving, and so does
  the still prop.
*/
import { forwardRef } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-file-copy{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-file-copy *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-copy .a{animation:pxi-file-copy-a .9s}@keyframes pxi-file-copy-a{0%{animation-timing-function:cubic-bezier(.55,0,1,.45)}22%{transform:translate(-4px,3.4px) scale(.96)}32%{transform:translate(-4px,3.4px) scale(.96);animation-timing-function:cubic-bezier(.23,1,.32,1)}54%{transform:translate(1.6px,-1.6px) scale(1.04)}76%{transform:translate(-.2px,.2px)}90%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-file-copy .b{animation:pxi-file-copy-b .9s}@keyframes pxi-file-copy-b{0%{animation-timing-function:cubic-bezier(.55,0,1,.45)}22%{transform:translate(1.4px,-.6px)}32%{transform:translate(1.4px,-.6px);animation-timing-function:cubic-bezier(.23,1,.32,1)}54%{transform:translate(-1.2px,1px)}76%{transform:none}}}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

/** Copy file: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconFileCopy = forwardRef(function IconFileCopy({ size, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-file-copy" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-file-copy ${className}` : "pxi pxi-file-copy"}
      >
        <path className="a" d="M8.5 6A3.5 3.5 0 0 1 12 2.5L15.09 2.5A1 1 0 0 1 15.79 2.79L20.46 7.46A1 1 0 0 1 20.75 8.16L20.75 13.5A3.5 3.5 0 0 1 17.25 17L12 17A3.5 3.5 0 0 1 8.5 13.5ZM15.25 2.75L15.25 6.4A1.6 1.6 0 0 0 16.85 8L20.5 8" />
        <path className="b" d="M5.25 7A3.4 3.4 0 0 0 3.25 10.1V17.75A3.75 3.75 0 0 0 7 21.5H14.25A3.4 3.4 0 0 0 17 20.25" />
      </svg>
    </>
  );
});
