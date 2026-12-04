import { MeshGradient } from "@paper-design/shaders-react";
import { useReducedMotion } from "motion/react";
import { landing } from "@/content/landing";
import { WaitlistForm } from "../WaitlistForm";

export function HeroSection() {
  const reduce = useReducedMotion();

  return (
    <section id="inicio" className="relative flex min-h-screen items-center overflow-hidden px-6 pt-24 pb-16">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <MeshGradient
          colors={["#ffffff", "#f3f3f3", "#e5e5e5", "#e6ebf7"]}
          distortion={0.45}
          swirl={0.15}
          speed={reduce ? 0 : 0.12}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <div className="relative mx-auto w-full max-w-4xl text-center">
        <p className="font-mono text-sm text-muted">{landing.hero.kicker}</p>
        <h1 className="mt-4 font-display text-7xl leading-none tracking-tight text-ink sm:text-8xl md:text-[8.5rem]">
          {landing.hero.title}
        </h1>
        <p className="mx-auto mt-6 max-w-xl font-display text-2xl tracking-tight md:text-3xl">
          {landing.hero.headline}
        </p>
        <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-muted md:text-lg">
          {landing.hero.copy}
        </p>
        <WaitlistForm />
      </div>
    </section>
  );
}
