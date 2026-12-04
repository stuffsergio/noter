// Cabecera común de las secciones de la landing, inspirada en blomo.app:
// centrada, título en dos tonos (afirmación en tinta + remate atenuado) y una línea de apoyo pequeña.
export function SectionHeader({ title, subtitle, aside }) {
  return (
    <header className="mx-auto max-w-3xl text-center">
      <h2 className="font-display text-4xl leading-[1.05] tracking-[-0.035em] text-balance md:text-[3.5rem]">
        {title}
        {subtitle ? <span className="block text-ink/40">{subtitle}</span> : null}
      </h2>
      {aside ? (
        <p className="mx-auto mt-6 max-w-md text-[17px] leading-relaxed text-pretty text-ink/60">{aside}</p>
      ) : null}
    </header>
  );
}
