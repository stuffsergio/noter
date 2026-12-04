import { Link } from "react-router-dom";
import { landing } from "@/content/landing";
import { Reveal } from "../Reveal";

export function CommanderSection() {
  const { commander } = landing;
  return (
    <section id="como-usar" className="flex min-h-screen scroll-mt-24 items-center bg-line/30 px-6 py-24">
      <div className="mx-auto w-full max-w-5xl">
        <Reveal>
          <p className="font-mono text-sm text-muted">{commander.number}</p>
          <h2 className="mt-3 font-display text-4xl tracking-tight md:text-6xl">{commander.title}</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{commander.caption}</p>
          <ol className="mt-10 grid gap-3 sm:grid-cols-2">
            {commander.steps.map((step) => (
              <li key={step.key} className="flex items-center gap-4 rounded-lg border border-line bg-bg p-4">
                <span className="inline-flex h-10 items-center rounded-sm border border-line px-3 font-mono text-sm">
                  {step.key}
                  {step.hint ? <span className="ml-2 text-muted">{step.hint}</span> : null}
                </span>
                <span className="text-[15px]">{step.text}</span>
              </li>
            ))}
          </ol>
          <Link
            to="/docs"
            className="mt-8 inline-flex h-11 items-center rounded-full border border-line bg-bg px-5 font-display hover:bg-line/40"
          >
            {commander.cta}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
