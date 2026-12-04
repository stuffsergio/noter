import { CheckIcon } from "@/components/icons/Icons";
import { cn } from "@/lib/cn";

export function ContextMenuItem({ item, active, onSelect }) {
  if (item.separator) {
    return <div role="separator" className="my-1 h-px bg-line" />;
  }

  if (item.group) {
    return <div className="px-2 pt-1.5 pb-0.5 text-sm text-muted">{item.label}</div>;
  }

  return (
    <button
      type="button"
      role="menuitem"
      disabled={item.disabled}
      className={cn(
        "flex h-8 w-full items-center gap-2 rounded-sm px-2 text-left text-sm",
        item.danger ? "text-danger" : "text-ink",
        active && !item.disabled && "bg-line/80",
        item.disabled && "opacity-40",
      )}
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={item.disabled ? undefined : () => onSelect.hover?.()}
      onClick={() => onSelect.choose(item)}
    >
      <span className="grid size-4 shrink-0 place-items-center">
        {item.checked ? <CheckIcon className="size-3.5" /> : null}
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.shortcut ? <span className="shrink-0 font-mono text-sm text-muted">{item.shortcut}</span> : null}
    </button>
  );
}
