// Cabecera común de las secciones de la landing: número, título grande y texto de apoyo.
export function SectionHeader({ number, title, aside }) {
  return (
    <header className="grid gap-6 md:grid-cols-[minmax(0,1fr)_22rem] md:items-end">
      <div>
        <p className="font-mono text-sm text-muted">{number}</p>
        <h2 className="mt-3 font-display text-4xl leading-[1.02] tracking-[-0.035em] md:text-6xl">{title}</h2>
      </div>
      {aside ? <p className="text-[17px] leading-relaxed text-ink/65 md:pb-1.5">{aside}</p> : null}
    </header>
  );
}
