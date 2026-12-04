import { Link } from "react-router-dom";

export default function SoonPage({ title }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-sm text-muted">noter</p>
        <h1 className="mt-3 font-display text-4xl tracking-tight">{title}</h1>
        <p className="mt-3 text-muted">Esta parte llega en la siguiente fase.</p>
        <Link to="/" className="mt-6 inline-block font-display text-accent">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
