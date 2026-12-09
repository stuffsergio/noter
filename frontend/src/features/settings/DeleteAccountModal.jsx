import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { deleteMe } from "@/services";

export function DeleteAccountModal({ open, username, onClose }) {
  const { logout, refreshUser } = useAuth();
  const push = useToast();
  const navigate = useNavigate();
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [seenOpen, setSeenOpen] = useState(open);

  if (open !== seenOpen) {
    setSeenOpen(open);
    if (open) {
      setConfirmation("");
      setError("");
      setDeleting(false);
    }
  }

  const phrase = `Eliminar ${username}`;
  const matches = confirmation === phrase;

  function requestClose() {
    if (deleting) return;
    onClose();
  }

  async function onConfirm() {
    if (deleting || confirmation !== phrase) return;
    setDeleting(true);
    setError("");
    try {
      await deleteMe(confirmation);
    } catch (cause) {
      setDeleting(false);
      setError(cause?.message || "No se ha podido eliminar la cuenta.");
      return;
    }
    try {
      await logout();
    } catch {
      await refreshUser();
    }
    push({ message: "Tu cuenta ha sido eliminada.", variant: "success" });
    navigate("/");
  }

  return (
    <Modal
      open={open}
      title="Eliminar cuenta"
      dismissible={!deleting}
      onClose={requestClose}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={requestClose} disabled={deleting}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            size="sm"
            className="h-auto max-w-full min-h-9 min-w-0 shrink whitespace-normal px-4 py-2 text-center leading-snug"
            onClick={onConfirm}
            disabled={!matches || deleting}
          >
            {deleting ? <Loader label="Eliminando cuenta" /> : "Eliminar cuenta definitivamente"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p>Esta acción es permanente. Se eliminarán tu cuenta, tus carpetas y todos tus documentos.</p>
        <label className="block text-ink/75">
          <span className="block">
            Para confirmar, escribe <span className="text-ink">Eliminar {username}</span>
          </span>
          <Input
            className="mt-3"
            value={confirmation}
            onChange={(event) => {
              setConfirmation(event.target.value);
              setError("");
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              onConfirm();
            }}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={deleting}
            aria-invalid={error ? true : undefined}
          />
        </label>
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
