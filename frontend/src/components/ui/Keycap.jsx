import { Fragment } from "react";
import { cn } from "@/lib/cn";

// Atajo dibujado como teclas: "Ctrl+\" → [Ctrl] + [\]. Mismo estilo que las teclas de la landing y los docs.
export function Keycap({ shortcut, className }) {
  const keys = shortcut.split("+");
  return (
    <kbd className={cn("inline-flex items-center gap-1 align-middle whitespace-nowrap", className)}>
      {keys.map((key, index) => (
        <Fragment key={index}>
          {index > 0 && <span className="text-xs text-muted">+</span>}
          <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-line border-b-2 bg-bg px-1.5 font-mono text-xs leading-none text-ink">
            {key}
          </kbd>
        </Fragment>
      ))}
    </kbd>
  );
}
