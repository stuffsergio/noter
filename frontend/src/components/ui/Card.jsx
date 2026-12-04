import { cn } from "@/lib/cn";

export function Card({ className, ...props }) {
  return (
    <div
      className={cn("rounded-lg border border-line bg-bg", className)}
      {...props}
    />
  );
}
