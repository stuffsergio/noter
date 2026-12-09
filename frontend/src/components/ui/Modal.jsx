import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";

export function Modal({
  open,
  title,
  children,
  onClose,
  closeLabel = "Cerrar",
  actions,
  dismissible = true,
  animated = false,
}) {
  const ref = useRef(null);
  const titleId = useId();
  const [present, setPresent] = useState(open);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!animated) return undefined;
    if (open) {
      const frame = requestAnimationFrame(() => {
        setPresent(true);
        requestAnimationFrame(() => setEntered(true));
      });
      return () => cancelAnimationFrame(frame);
    }
    const frame = requestAnimationFrame(() => setEntered(false));
    const timer = window.setTimeout(() => setPresent(false), 180);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [animated, open]);

  const shown = animated ? present : open;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (shown && !dialog.open) dialog.showModal();
    if (!shown && dialog.open) dialog.close();
  }, [shown]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-entered={animated && entered ? "true" : "false"}
      onCancel={(event) => {
        if (!dismissible || animated) event.preventDefault();
        if (dismissible && animated) onClose();
      }}
      onClose={onClose}
      className={cn(
        "m-auto w-[min(100%-2rem,28rem)] rounded-[24px] bg-bg p-0 text-ink shadow-[0_0_0_1px_rgba(5,5,5,0.04),0_8px_24px_-8px_rgba(5,5,5,0.12),0_32px_80px_-24px_rgba(5,5,5,0.25)]",
        animated ? "modal-pop" : "backdrop:bg-ink/25 backdrop:backdrop-blur-[2px]",
      )}
    >
      <div className="p-7">
        <h2 id={titleId} className="font-sans text-[1.375rem] leading-tight tracking-[-0.02em]">
          {title}
        </h2>
        <div className="mt-3 text-[15px] leading-relaxed text-ink/75">{children}</div>
        <div className="mt-7 flex flex-wrap justify-end gap-2">
          {actions ?? (
            <Button variant="secondary" size="sm" onClick={onClose}>
              {closeLabel}
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
