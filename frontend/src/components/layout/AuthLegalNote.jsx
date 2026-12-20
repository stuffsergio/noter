import { Link } from "react-router-dom";

export function AuthLegalNote() {
  return (
    <p className="mt-6 text-center text-sm text-muted">
      <Link to="/privacidad" className="underline-offset-4 hover:text-ink hover:underline">
        Privacidad
      </Link>
      <span aria-hidden="true"> · </span>
      <Link to="/terminos" className="underline-offset-4 hover:text-ink hover:underline">
        Términos
      </Link>
    </p>
  );
}
