import { cn } from "@/lib/cn";

export function Skeleton({ className }) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-line", className)}
      aria-hidden="true"
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 px-6 py-24">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="mt-6 h-40 w-full" />
    </div>
  );
}
