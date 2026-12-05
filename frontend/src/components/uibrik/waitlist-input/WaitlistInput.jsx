import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

// Waitlist Input de uibrik (https://uibrik.com/components/waitlist-input, gratuito y de uso comercial libre),
// pasado a JSX y al diseño de noter. Cambios respecto al original:
// - Sin TypeScript ni modo oscuro. Píldora blanca (rounded-full) con borde `line` y botón `accent` en font-display.
// - Textos por props (en español desde landing.js) y validación con el validador de noter (`validate`).
// - El error va en una línea reservada bajo el campo (no flotando), para no pisar el contador de debajo.
//
// Campo de email con el botón dentro. Al enviar, el botón se encoge a un spinner y luego todo el campo
// se convierte en la confirmación en el mismo hueco, así que la página no se mueve. Si `onSubmit` lanza
// un error con mensaje, se muestra debajo y el email se queda para reintentar.

const EASE_OUT = [0.23, 1, 0.32, 1];
const SPRING = { type: "spring", duration: 0.4, bounce: 0 };

export function WaitlistInput({
  placeholder,
  buttonLabel,
  loadingLabel,
  successMessage,
  invalidMessage,
  errorMessage,
  validate = (value) => value.length > 0,
  onSubmit,
  inputId,
  className,
}) {
  const reduce = useReducedMotion();
  const autoId = useId();
  const id = inputId ?? autoId;
  const input = useRef(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | done
  const [error, setError] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (status !== "idle") return;
    const value = email.trim();
    if (!validate(value)) {
      setError(invalidMessage);
      input.current?.focus();
      return;
    }
    setError(null);
    setStatus("loading");
    try {
      await onSubmit?.(value);
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error && err.message ? err.message : errorMessage);
      input.current?.focus();
    }
  };

  const fade = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 6, filter: "blur(4px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -6, filter: "blur(4px)" },
      };

  const done = successMessage.replace("{email}", email.trim());

  return (
    <form noValidate onSubmit={submit} aria-busy={status === "loading"} className={cn("w-full", className)}>
      <div
        className={cn(
          "relative flex h-14 items-center rounded-full border bg-white p-1.5 transition-[border-color,box-shadow] duration-200",
          status === "done"
            ? "border-success"
            : error
              ? "border-danger ring-3 ring-danger/15"
              : "border-line focus-within:border-accent/50 focus-within:ring-3 focus-within:ring-accent/15",
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {status === "done" ? (
            <motion.p
              key="done"
              role="status"
              {...fade}
              transition={{ duration: 0.35, ease: EASE_OUT, delay: 0.05 }}
              className="flex min-w-0 flex-1 items-center gap-2.5 px-3.5 text-[15px] text-ink"
            >
              <Check />
              <span className="truncate" title={done}>
                {done}
              </span>
            </motion.p>
          ) : (
            <motion.div
              key="form"
              {...fade}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="flex h-full min-w-0 flex-1 items-center gap-1"
            >
              <label htmlFor={id} className="sr-only">
                Email
              </label>
              <input
                ref={input}
                id={id}
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={254}
                spellCheck={false}
                placeholder={placeholder}
                value={email}
                readOnly={status === "loading"}
                aria-invalid={!!error || undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError(null);
                }}
                // El foco lo marca la píldora (focus-within); inline para ganar al :focus-visible global.
                style={{ outline: "none" }}
                className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-ink placeholder:text-muted"
              />
              <motion.button
                layout
                type="submit"
                disabled={status === "loading"}
                aria-busy={status === "loading"}
                transition={SPRING}
                whileTap={reduce ? undefined : { scale: 0.97 }}
                className="relative flex h-full shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-accent px-5 font-display text-white transition-opacity duration-150 hover:opacity-90 disabled:cursor-default"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {status === "loading" ? (
                    <motion.span
                      key="spin"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      className="block"
                    >
                      <Spinner />
                      <span className="sr-only">{loadingLabel}</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="label"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="block whitespace-nowrap"
                    >
                      {buttonLabel}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Línea reservada para el error: aparece sin mover lo que hay debajo. */}
      <div className="min-h-7">
        <AnimatePresence initial={false}>
          {error && (
            <motion.p
              id={`${id}-error`}
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="px-5 pt-2 text-center text-sm text-danger sm:text-left"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}

// Círculo verde cuyo tic se dibuja después de aparecer.
function Check() {
  return (
    <motion.svg
      aria-hidden
      width={20}
      height={20}
      viewBox="0 0 18 18"
      className="shrink-0"
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3, ease: EASE_OUT, delay: 0.1 }}
    >
      <circle cx={9} cy={9} r={9} className="fill-success" />
      <motion.path
        d="M5.5 9.2 7.8 11.5 12.5 6.5"
        fill="none"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-white"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, ease: EASE_OUT, delay: 0.25 }}
      />
    </motion.svg>
  );
}

function Spinner() {
  return (
    <svg aria-hidden width={18} height={18} viewBox="0 0 16 16" fill="none" className="animate-spin">
      <circle cx={8} cy={8} r={6.25} stroke="currentColor" strokeOpacity={0.3} strokeWidth={1.5} />
      <path d="M14.25 8A6.25 6.25 0 0 0 8 1.75" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}
