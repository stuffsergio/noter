import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
    const rect = node.getBoundingClientRect();
    let left = x;
    let top = y;
    if (left + rect.width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - rect.width - 8);
    if (top + rect.height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - rect.height - 8);
    setPosition({ left, top });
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
      className="noter-pop editor-motion fixed z-[80] w-64 rounded-lg border border-line bg-bg p-1 shadow-lg"
      style={{ left: position.left, top: position.top, transformOrigin: "top left" }}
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
