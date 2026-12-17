import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { HoldButton } from "@/components/ui/HoldButton";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { deleteMe } from "@/services";

const HOLD_MS = 1600; // tiempo que hay que mantener pulsado "Eliminar cuenta"

export function DangerZone() {
  const { user, logout, refreshUser } = useAuth();
  const push = useToast();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  async function onDelete() {
    if (deleting || !user) return;
    setDeleting(true);
    try {
      // La API pide la frase de confirmación; mantener pulsado el botón es la confirmación.
      await deleteMe(`Eliminar ${user.username}`);
    } catch (cause) {
      setDeleting(false);
      push({ message: cause?.message || "No se ha podido eliminar la cuenta.", variant: "error" });
      return;
    }

    // Primero a la landing y después se cierra la sesión, para que la página de ajustes no salte antes a /login.
    navigate("/");
    try {
      await logout();
    } catch {
      await refreshUser();
    }
    push({ message: "Tu cuenta ha sido eliminada.", variant: "success" });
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
        <Button variant="secondary" onClick={onLogout} disabled={leaving || deleting}>
          {leaving ? <Loader label="Cerrando sesión" /> : "Cerrar sesión"}
        </Button>
      </div>
      <div className="mt-5 flex flex-col gap-3 border-t border-danger/30 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-[15px]">Eliminar cuenta</h3>
          <p id="settings-delete-help" className="mt-1 text-sm leading-relaxed text-muted">
            Se eliminarán tu cuenta, tus carpetas y todos tus documentos. Mantén pulsado el botón para
            confirmarlo.
          </p>
        </div>
        <HoldButton
          variant="danger"
          duration={HOLD_MS}
          aria-describedby="settings-delete-help"
          onConfirm={onDelete}
          disabled={leaving || deleting}
        >
          {deleting ? <Loader label="Eliminando cuenta" /> : "Eliminar cuenta"}
        </HoldButton>
      </div>
    </section>
  );
}
