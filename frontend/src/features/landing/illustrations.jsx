import { useReducedMotion } from "motion/react";
import { motion } from "motion/react";

function Frame({ children }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="text-ink"
      animate={reduce ? undefined : { y: [0, -4, 0] }}
      transition={reduce ? undefined : { duration: 4, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}

export function SafeIllustration() {
  return (
    <Frame>
      <svg viewBox="0 0 160 110" className="h-24 w-full" fill="none" aria-hidden="true">
        <rect x="48" y="36" width="64" height="50" rx="14" stroke="currentColor" strokeWidth="1.6" />
        <path d="M68 36v-6a12 12 0 0 1 24 0v6" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="80" cy="60" r="4" className="fill-accent" />
      </svg>
    </Frame>
  );
}

export function ShareIllustration() {
  return (
    <Frame>
      <svg viewBox="0 0 160 110" className="h-24 w-full" fill="none" aria-hidden="true">
        <circle cx="52" cy="55" r="14" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="108" cy="40" r="12" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="108" cy="74" r="12" stroke="currentColor" strokeWidth="1.6" />
        <path d="M66 52l30-8M66 58l30 10" className="stroke-accent" strokeWidth="1.6" />
      </svg>
    </Frame>
  );
}

export function FoldersIllustration() {
  return (
    <Frame>
      <svg viewBox="0 0 160 110" className="h-24 w-full" fill="none" aria-hidden="true">
        <path d="M36 42h28l8 8h52a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8V42z" stroke="currentColor" strokeWidth="1.6" />
        <rect x="70" y="28" width="48" height="14" rx="4" className="stroke-accent" strokeWidth="1.6" />
        <path d="M52 68h56M52 78h36" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </Frame>
  );
}
