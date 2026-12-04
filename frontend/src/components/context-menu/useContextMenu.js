import { useContext } from "react";
import { ContextMenuContext } from "./context-menu-context";

export function useContextMenu() {
  const value = useContext(ContextMenuContext);
  if (!value) throw new Error("useContextMenu debe usarse dentro de ContextMenuProvider");
  return value;
}
