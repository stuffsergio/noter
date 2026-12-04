import { useCallback, useMemo, useState } from "react";
import { ContextMenu } from "./ContextMenu";
import { ContextMenuContext } from "./context-menu-context";

export function ContextMenuProvider({ children }) {
  const [menu, setMenu] = useState(null);
  const close = useCallback(() => setMenu(null), []);
  const open = useCallback((event, items) => {
    event.preventDefault();
    event.stopPropagation();
    setMenu({ x: event.clientX, y: event.clientY, items });
  }, []);
  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <ContextMenuContext.Provider value={value}>
      {children}
      {menu ? <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={close} /> : null}
    </ContextMenuContext.Provider>
  );
}
