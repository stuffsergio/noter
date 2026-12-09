import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { DeleteAccountModal } from "./DeleteAccountModal";

export function DangerZone() {
  const { user, logout } = useAuth();
  const push = useToast();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const [open, setOpen] = useState(false);

  async function onLogout() {
    if (leaving) return;
    setLeaving(true);
    try {
      await logout();
      navigate("/");
    } catch (cause) {
      setLeaving(false);
      push({
        message: cause?.message || "No se ha podido cerrar la sesión.",
        variant: "error",
      });
    }
  }

  if (!user) return null;

  return (
    <section aria-labelledby="settings-danger" className="rounded-lg border border-danger px-6 py-6 sm:px-7">
      <h2 id="settings-danger" className="font-display text-2xl tracking-tight text-danger">
        Zona de peligro
      </h2>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-[15px]">Cerrar sesión</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">Cierra la sesión en este navegador.</p>
        </div>
        <Button variant="secondary" onClick={onLogout} disabled={leaving}>
          {leaving ? <Loader label="Cerrando sesión" /> : "Cerrar sesión"}
        </Button>
      </div>
      <div className="mt-5 flex flex-col gap-3 border-t border-danger/30 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-[15px]">Eliminar cuenta</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Se eliminarán tu cuenta, tus carpetas y todos tus documentos.
          </p>
        </div>
        <Button variant="danger" aria-haspopup="dialog" onClick={() => setOpen(true)} disabled={leaving}>
          Eliminar cuenta
        </Button>
      </div>
      <DeleteAccountModal open={open} username={user.username} onClose={() => setOpen(false)} />
    </section>
  );
}
