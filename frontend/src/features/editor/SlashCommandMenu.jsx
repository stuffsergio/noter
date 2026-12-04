import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

export function SlashCommandMenu({ query, commands, index, left, bottom, onHover, onSelect }) {
  const ref = useRef(null);
  const [position, setPosition] = useState({ left, top: bottom + 6 });

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    let x = left;
    let y = bottom + 6;
    if (x + rect.width > window.innerWidth - 8) x = Math.max(8, window.innerWidth - rect.width - 8);
    if (y + rect.height > window.innerHeight - 8) y = Math.max(8, bottom - rect.height - 6);
    setPosition({ left: x, top: Math.max(8, y) });
  }, [left, bottom, commands, query]);

  return createPortal(
    <div
      ref={ref}
      role="listbox"
      aria-label="Comandos"
      className="noter-pop editor-motion fixed z-[70] max-h-80 w-56 overflow-y-auto rounded-lg border border-line bg-bg p-1 shadow-lg"
      style={{ left: position.left, top: position.top }}
    >
      {commands.length === 0 ? (
        <p className="px-2 py-2 text-sm text-muted">Sin resultados</p>
      ) : (
        commands.map((command, commandIndex) => (
          <button
            key={command.id}
            type="button"
            role="option"
            aria-selected={commandIndex === index}
            className={cn(
              "flex h-8 w-full items-center rounded-sm px-2 text-left text-sm text-ink",
              commandIndex === index && "bg-line/80",
            )}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onHover(commandIndex)}
            onClick={() => onSelect(command)}
          >
            {command.label}
          </button>
        ))
      )}
    </div>,
    document.body,
  );
}
