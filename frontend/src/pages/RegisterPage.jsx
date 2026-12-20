import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLegalNote } from "@/components/layout/AuthLegalNote";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";

const fields = [
  { name: "name", label: "Nombre", autoComplete: "name" },
  { name: "username", label: "Nombre de usuario", autoComplete: "username" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "password", label: "Contraseña", type: "password", autoComplete: "new-password" },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", username: "", email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function setValue(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setPending(true);
    try {
      await register(values);
      navigate("/entrar");
    } catch (cause) {
      setFieldErrors(cause?.fields ?? {});
      if (!cause?.fields) setError(cause?.message || "No se ha podido crear la cuenta.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="rounded-lg border border-line p-6">
        <p className="font-mono text-sm text-muted">noter</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">Crear cuenta</h1>
        <form className="mt-6 flex flex-col gap-3" onSubmit={onSubmit}>
          {fields.map((field) => (
            <label key={field.name} className="flex flex-col gap-1.5 text-sm">
              {field.label}
              <Input
                type={field.type || "text"}
                name={field.name}
                autoComplete={field.autoComplete}
                value={values[field.name]}
                onChange={(event) => setValue(field.name, event.target.value)}
                required
              />
              {fieldErrors[field.name] ? (
                <span className="text-danger">{fieldErrors[field.name]}</span>
              ) : null}
            </label>
          ))}
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button className="mt-2" type="submit" disabled={pending}>
            {pending ? <Loader label="Creando cuenta" /> : "Crear cuenta"}
          </Button>
        </form>
        <p className="mt-4 text-sm text-muted">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className="font-display text-accent">
            Iniciar sesión
          </Link>
        </p>
        </div>
        <AuthLegalNote />
      </div>
    </main>
  );
}
