import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { checkUsername, updateMe } from "@/services";

const USERNAME_CHECK_MS = 400;

export function ProfileSection() {
  const { user, refreshUser } = useAuth();
  const push = useToast();
  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [checked, setChecked] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const requestId = useRef(0);
  const timer = useRef(0);

  const currentUsername = user?.username ?? "";

  useEffect(() => {
    const activeTimer = timer;
    const activeRequest = requestId;
    return () => {
      window.clearTimeout(activeTimer.current);
      activeRequest.current += 1;
    };
  }, []);

  function onNameChange(event) {
    setName(event.target.value);
    setFieldErrors((current) => ({ ...current, name: undefined }));
    setError("");
  }

  function onUsernameChange(event) {
    const value = event.target.value;
    setUsername(value);
    setFieldErrors((current) => ({ ...current, username: undefined }));
    setError("");
    window.clearTimeout(timer.current);
    const id = ++requestId.current;
    setChecked(null);
    if (value === currentUsername) return;
    timer.current = window.setTimeout(() => {
      checkUsername(value)
        .then((result) => {
          if (requestId.current !== id) return;
          setChecked({ username: value, available: result?.available === true });
        })
        .catch(() => {
          if (requestId.current !== id) return;
          setChecked({ username: value, failed: true });
        });
    }, USERNAME_CHECK_MS);
  }

  const dirty = name !== (user?.name ?? "") || username !== currentUsername;
  const usernameReady =
    username === currentUsername || (checked?.username === username && checked.available === true);
  const canSave = Boolean(user) && dirty && usernameReady && !saving;

  let usernameHint = null;
  if (!fieldErrors.username && username !== currentUsername) {
    if (checked?.username !== username) usernameHint = { text: "Comprobando…", className: "text-muted" };
    else if (checked.failed) usernameHint = { text: "No se ha podido comprobar.", className: "text-danger" };
    else if (checked.available) usernameHint = { text: "Disponible", className: "text-success" };
    else usernameHint = { text: "No disponible", className: "text-danger" };
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (!canSave) return;
    window.clearTimeout(timer.current);
    requestId.current += 1;
    setSaving(true);
    setError("");
    setFieldErrors({});
    try {
      const result = await updateMe({ name, username });
      const updated = (await refreshUser()) ?? result?.user ?? null;
      if (updated) {
        setName(updated.name ?? "");
        setUsername(updated.username ?? "");
      }
      setChecked(null);
      push({ message: "Cambios guardados", variant: "success" });
    } catch (cause) {
      setFieldErrors(cause?.fields ?? {});
      if (!cause?.fields) setError(cause?.message || "No se han podido guardar los cambios.");
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <section aria-labelledby="settings-profile">
      <h2 id="settings-profile" className="font-display text-2xl tracking-tight">
        Perfil
      </h2>
      <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit}>
        <label className="flex flex-col gap-1.5 text-sm">
          Nombre
          <Input
            name="name"
            autoComplete="name"
            value={name}
            onChange={onNameChange}
            disabled={saving}
            aria-invalid={fieldErrors.name ? true : undefined}
          />
          {fieldErrors.name ? (
            <span className="text-danger" role="alert">
              {fieldErrors.name}
            </span>
          ) : null}
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Nombre de usuario
          <Input
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={onUsernameChange}
            disabled={saving}
            aria-invalid={fieldErrors.username ? true : undefined}
          />
          {fieldErrors.username ? (
            <span className="text-danger" role="alert">
              {fieldErrors.username}
            </span>
          ) : usernameHint ? (
            <span className={usernameHint.className} role="status">
              {usernameHint.text}
            </span>
          ) : null}
        </label>
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="mt-2 self-start" disabled={!canSave}>
          {saving ? <Loader label="Guardando" /> : "Guardar cambios"}
        </Button>
      </form>
    </section>
  );
}
