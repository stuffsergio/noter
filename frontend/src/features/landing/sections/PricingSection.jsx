import { CheckIcon } from "@/components/icons/Icons";
import { landing } from "@/content/landing";
import { scrollToWaitlist } from "../scroll";
import { Reveal } from "../Reveal";

export function PricingSection() {
  const { pricing } = landing;
  return (
    <section id="precio" className="flex min-h-screen scroll-mt-24 items-center px-6 py-24">
      <div className="mx-auto w-full max-w-5xl">
        <Reveal>
          <p className="font-mono text-sm text-muted">{pricing.number}</p>
          <h2 className="mt-3 font-display text-4xl tracking-tight md:text-6xl">{pricing.title}</h2>
          <article className="mx-auto mt-12 max-w-lg rounded-lg border border-line p-8">
            <p className="font-display text-sm text-muted">{pricing.plan}</p>
            <p className="mt-3 flex items-end gap-3">
              <span className="font-mono text-5xl">{pricing.price}</span>
              <span className="pb-1 text-muted">{pricing.forever}</span>
            </p>
            <ul className="mt-8 space-y-3">
              {pricing.includes.map((item) => (
                <li key={item} className="flex items-start gap-3 text-[15px]">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-accent" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-8 font-display text-sm">Por ser open source</p>
            <ul className="mt-3 space-y-3">
              {pricing.opensource.map((item) => (
                <li key={item} className="flex items-start gap-3 text-[15px] text-muted">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-ink" />
                  {item}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={scrollToWaitlist}
              className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-full bg-accent font-display text-white"
            >
              {pricing.cta}
            </button>
          </article>
          <p className="mx-auto mt-8 max-w-lg text-center text-sm text-muted">{pricing.soon}</p>
        </Reveal>
      </div>
    </section>
  );
}
