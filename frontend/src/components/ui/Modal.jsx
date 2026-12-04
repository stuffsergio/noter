import { useEffect, useId, useRef } from "react";
import { Button } from "./Button";

export function Modal({
  open,
  title,
  children,
  onClose,
  closeLabel = "Cerrar",
  actions,
  dismissible = true,
}) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (!dismissible) event.preventDefault();
      }}
      onClose={onClose}
      className="w-[min(100%-2rem,28rem)] rounded-lg border border-line bg-bg p-0 text-ink backdrop:bg-ink/30"
    >
      <div className="p-6">
        <h2 id={titleId} className="font-display text-xl">
          {title}
        </h2>
        <div className="mt-3 text-[15px] leading-relaxed">{children}</div>
        <div className="mt-6 flex justify-end gap-2">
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
