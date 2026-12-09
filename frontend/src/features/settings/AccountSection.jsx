import { useAuth } from "@/hooks/useAuth";

export function AccountSection() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <section aria-labelledby="settings-account">
      <h2 id="settings-account" className="font-display text-2xl tracking-tight">
        Cuenta
      </h2>
      <div className="mt-6">
        <p className="text-sm text-muted">Email</p>
        <p className="mt-1.5 text-[15px] break-all">{user.email}</p>
        <p className="mt-2 text-sm text-muted">El email no se puede cambiar por ahora.</p>
      </div>
    </section>
  );
}
