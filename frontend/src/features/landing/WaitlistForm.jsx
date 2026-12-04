import { useEffect, useState } from "react";
import NumberFlow from "@number-flow/react";
import { Loader } from "@/components/ui/Loader";
import { landing } from "@/content/landing";
import { isValidEmail, normalizeEmail } from "@/lib/validators";
import { getWaitlistCount, joinWaitlist } from "@/services";

const messages = {
  INVALID_EMAIL: "Introduce un email válido.",
  ALREADY_REGISTERED: "Este email ya está en la lista.",
  RATE_LIMITED: "Demasiados intentos. Prueba de nuevo en un minuto.",
};

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [count, setCount] = useState(null);

  useEffect(() => {
    let live = true;
    getWaitlistCount()
      .then((data) => {
        if (live) setCount(data.count);
      })
      .catch(() => {
        if (live) setCount(null);
      });
    return () => {
      live = false;
    };
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    if (status === "loading") return;
    if (!isValidEmail(email)) {
      setStatus("invalid");
      setMessage("Introduce un email válido.");
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      await joinWaitlist(normalizeEmail(email));
      setStatus("success");
      setCount((current) => (current == null ? 1 : current + 1));
    } catch (error) {
      setStatus("error");
      setMessage(messages[error.code] ?? "Algo ha fallado. Inténtalo de nuevo.");
    }
  }

  return (
    <div className="mx-auto mt-8 w-full max-w-md">
      {status === "success" ? (
        <p className="rounded-lg border border-line bg-bg/80 px-5 py-4 text-center" role="status">
          ¡Listo! Te avisaremos en cuanto noter esté disponible.
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="waitlist-email">
            Email
          </label>
          <input
            id="waitlist-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            placeholder="tu@email.com"
            value={email}
            aria-invalid={status === "invalid" || status === "error"}
            disabled={status === "loading"}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status === "invalid" || status === "error") {
                setStatus("idle");
                setMessage("");
              }
            }}
            className="h-12 w-full rounded-full border border-line bg-bg px-5 text-ink outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-accent px-5 font-display whitespace-nowrap text-white disabled:opacity-60"
          >
            {status === "loading" ? <Loader label="Enviando" /> : "Entrar en la lista"}
          </button>
        </form>
      )}
      <p className="mt-3 min-h-5 text-center text-sm" aria-live="polite">
        {status === "invalid" || status === "error" ? (
          <span className="rounded-full bg-bg/85 px-3 py-1 text-danger">{message}</span>
        ) : (
          ""
        )}
      </p>
      {count != null && (
        <p className="mt-1 text-center text-sm text-ink/75">
          <NumberFlow value={count} className="font-mono text-ink" /> {landing.hero.countLabel}
        </p>
      )}
    </div>
  );
}
