import { landing } from "@/content/landing";
import { FoldersIllustration, SafeIllustration, ShareIllustration } from "../illustrations";
import { Reveal } from "../Reveal";

const art = [SafeIllustration, ShareIllustration, FoldersIllustration];

export function FeaturesSection() {
  const { features } = landing;
  return (
    <section id="features" className="flex min-h-screen scroll-mt-24 items-center px-6 py-24">
      <div className="mx-auto w-full max-w-5xl">
        <Reveal>
          <p className="font-mono text-sm text-muted">{features.number}</p>
          <h2 className="mt-3 max-w-3xl font-display text-4xl tracking-tight md:text-6xl">
            {features.title}
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{features.problem}</p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.items.map((item, index) => {
              const Art = art[index];
              return (
                <article key={item.number} className="rounded-lg border border-line p-5">
                  <Art />
                  <p className="mt-2 font-mono text-sm text-muted">{item.number}</p>
                  <h3 className="mt-2 font-display text-xl tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{item.description}</p>
                </article>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
