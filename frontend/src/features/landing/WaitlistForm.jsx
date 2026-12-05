import { useEffect, useState } from "react";
import NumberFlow from "@number-flow/react";
import { WaitlistInput } from "@/components/uibrik/waitlist-input/WaitlistInput";
import { landing } from "@/content/landing";
import { isValidEmail, normalizeEmail } from "@/lib/validators";
import { getWaitlistCount, joinWaitlist } from "@/services";

export function WaitlistForm() {
  const { waitlist, countLabel } = landing.hero;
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

  // Traduce los códigos de error de la API a mensajes; WaitlistInput muestra el `message` del error.
  async function onSubmit(email) {
    try {
      await joinWaitlist(normalizeEmail(email));
    } catch (error) {
      throw new Error(waitlist.errors[error.code] ?? waitlist.error, { cause: error });
    }
    setCount((current) => (current == null ? 1 : current + 1));
  }

  return (
    <div className="mx-auto mt-8 w-full max-w-md">
      <WaitlistInput
        placeholder={waitlist.placeholder}
        buttonLabel={waitlist.button}
        loadingLabel={waitlist.loading}
        successMessage={waitlist.success}
        invalidMessage={waitlist.errors.INVALID_EMAIL}
        errorMessage={waitlist.error}
        validate={isValidEmail}
        onSubmit={onSubmit}
        inputId="waitlist-email"
      />
      {count != null && (
        <p className="text-center text-sm text-ink/75">
          <NumberFlow value={count} className="font-mono text-ink" /> {countLabel}
        </p>
      )}
    </div>
  );
}
