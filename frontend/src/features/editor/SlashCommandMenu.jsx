import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MenuHighlight } from "@/components/context-menu/ContextMenuItem";
import { FLOATING } from "@/components/ui/surface";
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
      data-lenis-prevent
      className={cn("noter-pop editor-motion editor-scroll fixed z-[70] max-h-[22rem] w-56 overflow-y-auto rounded-[14px] p-1.5", FLOATING)}
      style={{ left: position.left, top: position.top }}
    >
      {commands.length === 0 ? (
        <p className="px-2.5 py-2 text-sm text-muted">Sin resultados</p>
      ) : (
        commands.map((command, commandIndex) => (
          <button
            key={command.id}
            type="button"
            role="option"
            aria-selected={commandIndex === index}
            className="relative isolate flex h-8 w-full items-center rounded-md px-2.5 text-left text-sm text-ink"
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onHover(commandIndex)}
            onClick={() => onSelect(command)}
          >
            {commandIndex === index ? <MenuHighlight id="comando-activo" /> : null}
            {command.label}
          </button>
        ))
      )}
    </div>,
    document.body,
  );
}
