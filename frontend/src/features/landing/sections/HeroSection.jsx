import { landing } from "@/content/landing";
import { EditorMock } from "../EditorMock";
import { WaitlistForm } from "../WaitlistForm";

export function HeroSection() {
  const { hero } = landing;
  return (
    <section id="inicio" className="p-2 sm:p-3">
      <div className="relative isolate flex min-h-[calc(100svh-1rem)] flex-col overflow-hidden rounded-xl sm:min-h-[calc(100svh-1.5rem)]">
        <img
          src="/images/flores.webp"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full object-cover object-[50%_30%]"
        />
        {/* Velo lavanda arriba para que el texto se lea sobre el cielo */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(170,178,226,0.92)_0%,rgba(170,178,226,0.55)_38%,rgba(170,178,226,0)_70%)]"
        />

        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-5 pt-28 text-center sm:pt-32">
          <h1 className="font-display text-[clamp(5.5rem,19vw,15rem)] leading-[0.8] tracking-[-0.06em] text-ink">
            {hero.title}
          </h1>
          <p className="mt-7 font-display text-2xl tracking-tight text-ink md:text-[2rem]">{hero.headline}</p>
          <p className="mt-3 max-w-md text-[17px] leading-relaxed text-ink/70">{hero.copy}</p>
          <WaitlistForm />

          <div className="mt-12 w-full flex-1 translate-y-6 sm:mt-14">
            <EditorMock className="mx-auto max-w-4xl rounded-b-none" />
          </div>
        </div>
      </div>
    </section>
  );
}
