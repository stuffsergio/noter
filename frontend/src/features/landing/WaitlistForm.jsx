import { useEffect, useState } from "react";
import NumberFlow from "@number-flow/react";
import { Loader } from "@/components/ui/Loader";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";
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

  const isError = status === "invalid" || status === "error";
  const isLoading = status === "loading";
  const isSuccess = status === "success";
  const feedbackId = "waitlist-email-message";

  return (
    <div className="mx-auto mt-8 w-full max-w-md">
      <form onSubmit={onSubmit} noValidate aria-busy={isLoading} className="flex flex-col gap-1.5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1">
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
              aria-invalid={isError}
              aria-busy={isLoading}
              aria-describedby={isError || isSuccess ? feedbackId : undefined}
              disabled={isLoading || isSuccess}
              onChange={(event) => {
                setEmail(event.target.value);
                if (isError) {
                  setStatus("idle");
                  setMessage("");
                }
              }}
              className={cn(
                "h-12 w-full rounded-full border bg-white px-5 text-ink outline-none placeholder:text-muted disabled:opacity-100",
                isLoading && "pr-12",
                isError && "border-danger",
                isSuccess && "border-success bg-success/10",
                !isError && !isSuccess && "border-line",
              )}
            />
            {isLoading && (
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-ink">
                <Loader label="Enviando" />
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={isLoading || isSuccess}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-accent px-5 font-display whitespace-nowrap text-white disabled:opacity-60"
          >
            Entrar en la lista
          </button>
        </div>
        <p
          id={feedbackId}
          role={isSuccess ? "status" : undefined}
          aria-live={isError ? "polite" : undefined}
          className={cn(
            "min-h-5 px-3 text-center text-sm sm:text-left",
            isError ? "text-danger" : "text-ink",
          )}
        >
          {isSuccess ? "¡Listo! Te avisaremos en cuanto noter esté disponible." : isError ? message : ""}
        </p>
      </form>
      {count != null && (
        <p className="mt-1 text-center text-sm text-ink/75">
          <NumberFlow value={count} className="font-mono text-ink" /> {landing.hero.countLabel}
        </p>
      )}
    </div>
  );
}
