import { useCallback, useState } from "react";
import { randomId } from "@/lib/id";
import { cn } from "@/lib/cn";
import { FLOATING } from "./surface";
import { ToastContext } from "./toast-context";

// Aviso flotante con la superficie de la navbar; el tono lo marca un punto de color.
const tones = {
  default: "bg-ink/30",
  success: "bg-success",
  error: "bg-danger",
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((toast) => {
    const id = randomId();
    setToasts((current) => [...current, { id, variant: "default", ...toast }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(100%-2rem,22rem)] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn("noter-pop flex items-start gap-3 rounded-[16px] px-4 py-3 font-sans text-sm text-ink", FLOATING)}
          >
            <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", tones[toast.variant] ?? tones.default)} />
            <span className="min-w-0 flex-1 leading-relaxed">{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
