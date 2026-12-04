import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";

const DEMO = {
  email: "demo@noter.dev",
  password: "demo1234",
};

export default function DemoEntryPage() {
  const { login, status } = useAuth();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status !== "anonymous" || started.current) return;
    started.current = true;
    login(DEMO).catch((cause) => {
      started.current = false;
      setError(cause?.message || "No se ha podido entrar.");
    });
  }, [login, status]);

  function retry() {
    setError("");
    started.current = false;
    login(DEMO).catch((cause) => {
      setError(cause?.message || "No se ha podido entrar.");
    });
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-sm text-muted">noter</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">Entrando al editor</h1>
        {error ? (
          <>
            <p className="mt-3 text-danger" role="alert">
              {error}
            </p>
            <Button className="mt-6" onClick={retry}>
              Reintentar
            </Button>
          </>
        ) : (
          <p className="mt-3 inline-flex items-center gap-2 text-muted">
            <Loader />
            Abriendo la cuenta demo
          </p>
        )}
        <Link to="/" className="mt-6 block font-display text-accent">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
