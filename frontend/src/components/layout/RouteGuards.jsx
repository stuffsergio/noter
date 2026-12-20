import { Suspense } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";

const appEnabled = import.meta.env.VITE_APP_ENABLED !== "false";

export function Root() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Outlet />
    </Suspense>
  );
}

export function GuestRoute() {
  const { status } = useAuth();
  if (!appEnabled) return <Navigate to="/" replace />;
  if (status === "loading") return <PageSkeleton />;
  if (status === "authenticated") return <Navigate to="/entrar" replace />;
  return <Outlet />;
}

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (!appEnabled) return <Navigate to="/" replace />;
  if (status === "loading") return <PageSkeleton />;
  if (status !== "authenticated") {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return <Outlet />;
}
