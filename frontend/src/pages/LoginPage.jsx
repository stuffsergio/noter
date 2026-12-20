import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLegalNote } from "@/components/layout/AuthLegalNote";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await login({ email, password });
      const redirect = params.get("redirect") || "/entrar";
      navigate(redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/entrar");
    } catch (cause) {
      setError(
        cause?.code === "INVALID_CREDENTIALS"
          ? "Email o contraseña incorrectos."
          : cause?.message || "No se ha podido entrar.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="rounded-lg border border-line p-6">
        <p className="font-mono text-sm text-muted">noter</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">Iniciar sesión</h1>
        <form className="mt-6 flex flex-col gap-3" onSubmit={onSubmit}>
          <label className="flex flex-col gap-1.5 text-sm">
            Email
            <Input
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Contraseña
            <Input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button className="mt-2" type="submit" disabled={pending}>
            {pending ? <Loader label="Entrando" /> : "Entrar"}
          </Button>
        </form>
        <p className="mt-4 text-sm text-muted">
          ¿No tienes cuenta?{" "}
          <Link to="/registro" className="font-display text-accent">
            Crear una
          </Link>
        </p>
        </div>
        <AuthLegalNote />
      </div>
    </main>
  );
}
