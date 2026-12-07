import { useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

// Enlace con la ola del logo de la navbar: al entrar el ratón, cada letra da un minisalto de izquierda a
// derecha, una sola vez (letter-hop en index.css). Cada entrada cambia la `key` de las letras para
// reiniciar la animación. Con movimiento reducido no se mueve.
const HOP_STEP_MS = 55; // retraso entre letras

export function WaveLink({ text, to, className }) {
  const [wave, setWave] = useState(0);
  return (
    <Link to={to} aria-label={text} onPointerEnter={() => setWave((count) => count + 1)} className={className}>
      {[...text].map((letter, index) => (
        <span
          key={`${wave}-${index}`}
          aria-hidden="true"
          style={wave ? { animationDelay: `${index * HOP_STEP_MS}ms` } : undefined}
          className={cn(
            "inline-block",
            wave > 0 && "animate-[letter-hop_480ms_cubic-bezier(0.33,1,0.68,1)_both] motion-reduce:animate-none",
          )}
        >
          {letter}
        </span>
      ))}
    </Link>
  );
}
