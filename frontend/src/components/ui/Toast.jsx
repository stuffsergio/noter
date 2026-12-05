import { useCallback, useState } from "react";
import { randomId } from "@/lib/id";
import { cn } from "@/lib/cn";
import { ToastContext } from "./toast-context";

const tones = {
  default: "border-line text-ink",
  success: "border-success/30 text-success",
  error: "border-danger/30 text-danger",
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
            className={cn(
              "rounded-lg border bg-bg px-4 py-3 font-display text-sm shadow-lg",
              tones[toast.variant] ?? tones.default,
            )}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
