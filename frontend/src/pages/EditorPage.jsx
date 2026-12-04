import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";

const DEMO = {
  email: "demo@noter.dev",
  password: "demo1234",
};

export default function EditorPage() {
  const { login, logout, status, user } = useAuth();
  const [email, setEmail] = useState(DEMO.email);
  const [password, setPassword] = useState(DEMO.password);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [entered, setEntered] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await login({ email, password });
      setEntered(true);
    } catch (cause) {
      setError(cause?.message || "No se ha podido entrar.");
    } finally {
      setPending(false);
    }
  }

  async function onLogout() {
    await logout();
    setEntered(false);
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="w-full max-w-sm text-center">
        <p className="font-mono text-sm text-muted">noter</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">Editor</h1>

        {entered && status === "authenticated" && user ? (
          <div className="mt-6">
            <p className="text-ink">Has entrado como {user.name}.</p>
            <p className="mt-1 text-sm text-muted">{user.email}</p>
            <Button className="mt-6" variant="secondary" onClick={onLogout}>
              Cerrar sesión
            </Button>
          </div>
        ) : (
          <form className="mt-6 flex flex-col gap-3 text-left" onSubmit={onSubmit}>
            <p className="text-center text-sm text-muted">
              Entra con la cuenta demo para abrir el editor.
            </p>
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
              <p className="text-center text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
            <Button className="mt-2" type="submit" disabled={pending || status === "loading"}>
              {pending ? <Loader /> : "Entrar"}
            </Button>
          </form>
        )}

        <Link to="/" className="mt-6 inline-block font-display text-accent">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
