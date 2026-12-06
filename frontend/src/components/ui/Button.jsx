import { cn } from "@/lib/cn";

// Mismos botones que la navbar de la landing: los de color llevan una luz interior sutil y el secundario
// es blanco con un contorno de sombra en vez de borde.
const LIGHT = "shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),inset_0_8px_24px_-4px_rgba(255,255,255,0.16)]";

const variants = {
  primary: `bg-accent text-white ${LIGHT} hover:opacity-90`,
  secondary: "bg-bg text-ink shadow-[inset_0_0_0_1px_rgba(5,5,5,0.08),0_1px_2px_rgba(5,5,5,0.06)] hover:bg-surface",
  ghost: "bg-transparent text-ink hover:bg-ink/[0.06]",
  danger: `bg-danger text-white ${LIGHT} hover:opacity-90`,
};

const sizes = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[15px]",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-display whitespace-nowrap transition-[opacity,background-color] duration-150 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
