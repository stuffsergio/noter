import { useContext } from "react";
import { ToastContext } from "@/components/ui/toast-context";

export function useToast() {
  const push = useContext(ToastContext);
  if (!push) throw new Error("useToast debe usarse dentro de ToastProvider");
  return push;
}
