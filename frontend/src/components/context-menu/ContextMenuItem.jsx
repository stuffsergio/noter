import { motion, useReducedMotion } from "motion/react";
import { CheckIcon } from "@/components/icons/Icons";
import { SLIDE } from "@/components/ui/surface";
import { cn } from "@/lib/cn";

// Fondo de la opción señalada: uno solo que se desliza de una opción a otra, como en la navbar.
export function MenuHighlight({ id, danger = false }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      layoutId={id}
      aria-hidden="true"
      transition={reduce ? { duration: 0 } : SLIDE}
      className={cn("absolute inset-0 -z-10 rounded-md", danger ? "bg-danger/[0.08]" : "bg-ink/[0.06]")}
    />
  );
}

export function ContextMenuItem({ item, active, onSelect }) {
  if (item.separator) {
    return <div role="separator" className="mx-1.5 my-1 h-px bg-line" />;
  }

  if (item.group) {
    return <div className="px-2.5 pt-2 pb-1 text-[13px] text-muted">{item.label}</div>;
  }

  const highlighted = active && !item.disabled;

  return (
    <button
      type="button"
      role="menuitem"
      disabled={item.disabled}
      className={cn(
        "relative isolate flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-sm",
        item.danger ? "text-danger" : "text-ink",
        item.disabled && "opacity-40",
      )}
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={item.disabled ? undefined : () => onSelect.hover?.()}
      onClick={() => onSelect.choose(item)}
    >
      {highlighted ? <MenuHighlight id="menu-activo" danger={item.danger} /> : null}
      <span className="grid size-4 shrink-0 place-items-center">
        {item.checked ? <CheckIcon className="size-3.5" /> : null}
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.shortcut ? <span className="shrink-0 font-mono text-xs text-muted">{item.shortcut}</span> : null}
    </button>
  );
}
