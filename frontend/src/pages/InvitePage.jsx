import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { acceptInvite, getInvite } from "@/services";
import { roleLabel } from "@/features/editor/access";

export default function InvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [seenToken, setSeenToken] = useState(token);

  if (token !== seenToken) {
    setSeenToken(token);
    setStatus("loading");
    setInvite(null);
    setError("");
    setJoining(false);
  }

  useEffect(() => {
    let live = true;
    getInvite(token)
      .then((data) => {
        if (!live) return;
        setInvite(data.invite);
        setStatus("ready");
      })
      .catch((cause) => {
        if (!live) return;
        setStatus("error");
        setError(cause?.message || "Esta invitación no es válida.");
      });
    return () => {
      live = false;
    };
  }, [token]);

  async function join() {
    if (!invite || joining) return;
    if (invite.alreadyMember) {
      navigate(`/editor/${invite.documentId}`, { replace: true });
      return;
    }
    setJoining(true);
    setError("");
    try {
      const data = await acceptInvite(token);
      navigate(`/editor/${data.document.id}`, { replace: true });
    } catch (cause) {
      setError(cause?.message || "No se ha podido aceptar la invitación.");
      setJoining(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="w-full max-w-sm rounded-lg border border-line p-6">
        <p className="font-mono text-sm text-muted">noter</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">Invitación</h1>
        {status === "loading" ? (
          <div className="mt-6">
            <Loader label="Cargando invitación" />
          </div>
        ) : null}
        {status === "error" ? (
          <>
            <p className="mt-4 text-sm text-danger" role="alert">
              {error}
            </p>
            <Link to="/editor" className="mt-6 inline-flex font-display text-accent">
              Ir al editor
            </Link>
          </>
        ) : null}
        {status === "ready" && invite ? (
          <>
            <p className="mt-4 text-[15px] leading-relaxed text-ink/75">
              {invite.owner?.name || "Alguien"} te invita a «{invite.title || "Sin título"}».
            </p>
            <p className="mt-2 text-sm text-muted">{roleLabel(invite.alreadyMember ? invite.currentRole : invite.role)}</p>
            {error ? (
              <p className="mt-3 text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
            <Button className="mt-6 w-full" onClick={join} disabled={joining}>
              {joining ? <Loader label="Entrando" /> : invite.alreadyMember ? "Abrir documento" : "Unirme"}
            </Button>
          </>
        ) : null}
      </div>
    </main>
  );
}
