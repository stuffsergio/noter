import { useReducedMotion } from "motion/react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";

export function Loader({ size = "sm", label = "Cargando" }) {
  const reduce = useReducedMotion();
  const dot = size === "sm" ? "size-1.5" : "size-2";

  return (
    <span role="status" aria-label={label} className="inline-flex items-center gap-1">
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          className={cn("rounded-full bg-current", dot)}
          animate={reduce ? { opacity: 0.7 } : { opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : { duration: 0.8, repeat: Infinity, delay: index * 0.14, ease: "easeInOut" }
          }
        />
      ))}
    </span>
  );
}
