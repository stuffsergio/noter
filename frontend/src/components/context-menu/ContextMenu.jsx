import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FLOATING } from "@/components/ui/surface";
import { cn } from "@/lib/cn";
import { ContextMenuItem } from "./ContextMenuItem";

function actionableIndexes(items) {
  return items.flatMap((item, index) =>
    item.onSelect && !item.disabled && !item.separator && !item.group ? [index] : [],
  );
}

export function ContextMenu({ x, y, items, onClose }) {
  const ref = useRef(null);
  const [position, setPosition] = useState({ left: x, top: y });
  const [active, setActive] = useState(() => actionableIndexes(items)[0] ?? -1);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    // offsetWidth/scrollHeight dan el tamaño real: getBoundingClientRect lo daría encogido por la animación
    // de entrada (scale 0.96) y el menú podría salirse por abajo creyendo que cabe. Si no cabe, sube; si
    // es más alto que la ventana, se queda arriba con el alto de la ventana y hace scroll.
    const width = node.offsetWidth;
    const maxHeight = window.innerHeight - 16;
    const height = Math.min(node.scrollHeight, maxHeight);
    let left = x;
    let top = y;
    if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - width - 8);
    if (top + height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - height - 8);
    setPosition({ left, top, maxHeight });
  }, [x, y, items]);

  useEffect(() => {
    function onPointer(event) {
      if (ref.current?.contains(event.target)) return;
      onClose();
    }
    function onKey(event) {
      const indexes = actionableIndexes(items);
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (!indexes.length) return;
      const current = indexes.indexOf(active);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive(indexes[(current + 1 + indexes.length) % indexes.length]);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive(indexes[(current - 1 + indexes.length) % indexes.length]);
      } else if (event.key === "Enter") {
        event.preventDefault();
        const item = items[active];
        if (item?.onSelect) {
          onClose();
          item.onSelect();
        }
      }
    }
    function onScroll(event) {
      if (ref.current?.contains(event.target)) return;
      onClose();
    }
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onClose);
    };
  }, [active, items, onClose]);

  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label="Menú"
      // Lenis está parado en el editor y bloquea la rueda en todo lo que no lleve esta marca; el menú va
      // fuera del editor (portal), así que la necesita para poder hacer scroll.
      data-lenis-prevent
      className={cn("noter-pop editor-motion editor-scroll fixed z-[80] max-h-[calc(100dvh-1rem)] w-64 overflow-y-auto rounded-[14px] p-1.5", FLOATING)}
      style={{ left: position.left, top: position.top, maxHeight: position.maxHeight, transformOrigin: "top left" }}
    >
      {items.map((item, index) => (
        <ContextMenuItem
          key={`${item.label ?? "sep"}-${index}`}
          item={item}
          active={index === active}
          onSelect={{
            hover: () => setActive(index),
            choose: (chosen) => {
              onClose();
              chosen.onSelect?.();
            },
          }}
        />
      ))}
    </div>,
    document.body,
  );
}
