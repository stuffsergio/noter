/*
  IconFolderAdd: Add folder. An animated icon by PixilUI.
  Generated from the locked file icons/svg/folder-add.svg; regenerate it, never edit it by hand.

  The parent sets everything: hover or focus-visible on a button, link, [role=button] or [data-pxi] plays
  the hover move.
  --pxi-stroke sets the stroke width (1.5). Reduced motion shows the end shapes without moving, and so does
  the still prop.
*/
import { forwardRef } from "react";

// The icon's CSS. React hoists it once per icon id.
const css = `/* Animated icon by PixilUI. Drawn and animated by PixilUI. */
.pxi-folder-add{stroke-width:var(--pxi-stroke,1.5);overflow:visible}.pxi-folder-add *{transform-box:fill-box;transform-origin:center}@media (prefers-reduced-motion:no-preference){:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-folder-add .s{animation:pxi-folder-add-s .8s}@keyframes pxi-folder-add-s{0%{animation-timing-function:cubic-bezier(.55,0,1,.45)}18%{transform:scale(.3);opacity:0}19%{transform:translateY(-13px) rotate(-90deg) scale(.8);opacity:0;animation-timing-function:cubic-bezier(.55,0,1,.45)}28%{opacity:1}50%{transform:translateY(1.2px) rotate(0deg) scale(1.12,.86);animation-timing-function:cubic-bezier(.23,1,.32,1)}72%{transform:translateY(-.6px)}88%{transform:none}}:is(:where(button,a,[role=button],[data-pxi]):is(:hover,:focus-visible),[data-pxi-play]) .pxi-folder-add .f{animation:pxi-folder-add-f .8s}@keyframes pxi-folder-add-f{0%{animation-timing-function:cubic-bezier(.45,0,.2,1)}22%{transform:scale(.97,1.05)}40%{transform:scale(.97,1.05);animation-timing-function:cubic-bezier(.23,1,.32,1)}58%{transform:scale(1.05,.9);animation-timing-function:cubic-bezier(.23,1,.32,1)}78%{transform:scale(.99,1.02)}}}.pxi-folder-add .f{transform-box:view-box;transform-origin:12px 20.25px}`;
// What the still prop adds, once for every still icon on the page.
const stillCss = ".pxi[data-pxi-still] *{animation:none!important;transition:none!important}";

/** Add folder: the locked animated icon. Decorative (aria-hidden) unless given an aria-label. */
export const IconFolderAdd = forwardRef(function IconFolderAdd({ size, still = false, className, ...props }, ref) {
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  return (
    <>
      <style href="pxi-folder-add" precedence="pixilui-icons">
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
        className={className ? `pxi pxi-folder-add ${className}` : "pxi pxi-folder-add"}
      >
        <path className="f" d="M2.5 7.35A3.35 3.35 0 0 1 5.85 4L8.54 4A1.4 1.4 0 0 1 9.62 4.5L11.34 6.57A1.2 1.2 0 0 0 12.26 7L17.5 7A4 4 0 0 1 21.5 11L21.5 16A4.25 4.25 0 0 1 17.25 20.25L6.75 20.25A4.25 4.25 0 0 1 2.5 16Z" />
        <path className="s" d="M12 10.6L12 16.8M8.9 13.7L15.1 13.7" />
      </svg>
    </>
  );
});
