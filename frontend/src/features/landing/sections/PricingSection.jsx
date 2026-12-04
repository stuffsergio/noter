import { CheckIcon, GithubIcon } from "@/components/icons/Icons";
import { githubUrl, landing } from "@/content/landing";
import { scrollToWaitlist } from "../scroll";

// Grupo de ventajas dentro de la lista blanca: título pequeño y filas con icono.
function Group({ title, items }) {
  return (
    <div>
      <h3 className="px-4 pt-4 pb-2 text-sm text-muted">{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item} className="flex items-center gap-3 rounded-md px-4 py-3 text-[16px] leading-snug">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface">
              <CheckIcon className="size-3.5 text-accent" />
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PricingSection() {
  const { pricing } = landing;
  return (
    <section id="precio" className="flex min-h-screen scroll-mt-24 items-center px-5 py-24 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <p className="font-mono text-sm text-muted">{pricing.number}</p>
        <h2 className="mt-3 font-display text-4xl leading-[1.02] tracking-[-0.035em] md:text-6xl">
          {pricing.title}
        </h2>

        {/* Tarjeta gris con una lista blanca anidada dentro, sin sombras ni bordes. */}
        <article className="mt-14 grid gap-2 rounded-xl bg-surface p-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col justify-between gap-12 p-5 sm:p-8">
            <div>
              <h3 className="font-display text-xl tracking-tight">{pricing.plan}</h3>
              <p className="mt-1.5 text-[16px] text-ink/65">{pricing.planNote}</p>
            </div>
            <div>
              <p className="flex flex-wrap items-baseline gap-x-3 font-apple">
                <span className="text-[clamp(4.5rem,10vw,7.5rem)] leading-none font-semibold tracking-[-0.045em]">
                  {pricing.price}
                </span>
                <span className="text-[17px] font-medium text-muted">{pricing.forever}</span>
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={scrollToWaitlist}
                  className="inline-flex h-12 items-center rounded-full bg-accent px-5 font-display text-white transition-opacity duration-150 hover:opacity-90"
                >
                  {pricing.cta}
                </button>
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-bg px-5 font-display transition-colors duration-150 hover:bg-bg/70"
                >
                  <GithubIcon className="size-4" />
                  {pricing.github}
                </a>
              </div>
            </div>
          </div>

          <div className="grid gap-2 rounded-[24px] bg-bg p-2 sm:grid-cols-2">
            <Group title={pricing.includesTitle} items={pricing.includes} />
            <Group title={pricing.opensourceTitle} items={pricing.opensource} />
          </div>
        </article>

        <p className="mt-5 px-2 text-[15px] text-muted">{pricing.soon}</p>
      </div>
    </section>
  );
}
