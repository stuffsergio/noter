import { CheckIcon, GithubIcon } from "@/components/icons/Icons";
import { githubUrl, landing } from "@/content/landing";
import { scrollToWaitlist } from "../scroll";

function List({ title, items, tone }) {
  return (
    <div>
      <h3 className="font-display text-lg tracking-tight">{title}</h3>
      <ul className="mt-4 space-y-3 border-t border-line pt-4">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-3 text-[16px] leading-snug">
            <CheckIcon className={`mt-0.5 size-[18px] shrink-0 ${tone}`} />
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

        <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div>
            <p className="flex items-start gap-2 text-accent">
              <span className="font-mono text-[clamp(7rem,16vw,13rem)] leading-[0.8] tracking-[-0.06em]">
                {pricing.price}
              </span>
              <span className="mt-[0.15em] font-display text-[clamp(2.5rem,5vw,4rem)] leading-none">
                {pricing.currency}
              </span>
            </p>
            <p className="mt-4 text-[17px] text-ink/65">{pricing.forever}</p>
            <div className="mt-10 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={scrollToWaitlist}
                className="inline-flex h-12 items-center rounded-full bg-accent px-6 font-display text-white transition-opacity duration-150 hover:opacity-90"
              >
                {pricing.cta}
              </button>
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-line px-6 font-display transition-colors duration-150 hover:border-ink/30"
              >
                <GithubIcon className="size-4" />
                {pricing.github}
              </a>
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-2">
            <List title={pricing.includesTitle} items={pricing.includes} tone="text-accent" />
            <List title={pricing.opensourceTitle} items={pricing.opensource} tone="text-ink" />
          </div>
        </div>

        <p className="mt-20 rounded-lg bg-surface px-6 py-5 text-[16px] text-ink/75">{pricing.soon}</p>
      </div>
    </section>
  );
}
