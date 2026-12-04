import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-sm text-muted">404</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">Esta página no existe</h1>
        <Link
          to="/"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-accent px-5 font-display text-white"
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
