import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { cn } from "@/lib/cn";

// Botón que hay que mantener pulsado `duration` ms para confirmar una acción que no se puede deshacer.
// Mientras se pulsa, el relleno avanza dentro del botón de izquierda a derecha; si se suelta antes,
// vuelve rápido al principio y no pasa nada. Funciona con ratón, dedo y teclado (Espacio o Enter
// mantenidos). Con movimiento reducido el relleno sigue avanzando, porque es la información del progreso.
export function HoldButton({ duration = 1600, onConfirm, disabled, className, children, ...props }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function start() {
    if (disabled || holding) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      setHolding(false);
      onConfirm?.();
    }, duration);
  }

  function stop() {
    window.clearTimeout(timer.current);
    setHolding(false);
  }

  return (
    <Button
      {...props}
      disabled={disabled}
      className={cn("relative isolate touch-none overflow-hidden select-none", className)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        // Captura el puntero para que salir del botón con el dedo no lo suelte a medias.
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Puntero que ya no está activo: se sigue sin captura.
        }
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => {
        if (event.key === " " || event.key === "Enter") stop();
      }}
      onBlur={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      {/* Relleno del progreso: crece hacia la derecha mientras se mantiene y vuelve rápido al soltar. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 origin-left bg-ink/30"
        style={{
          transform: `scaleX(${holding ? 1 : 0})`,
          transition: `transform ${holding ? duration : 250}ms ${holding ? "linear" : "cubic-bezier(0.22, 1, 0.36, 1)"}`,
        }}
      />
      {children}
    </Button>
  );
}
