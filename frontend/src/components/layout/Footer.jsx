import { Fragment } from "react";
import { Link } from "react-router-dom";
import { StaticMeshGradient } from "@paper-design/shaders-react";
import { githubUrl, landing } from "@/content/landing";

// Azul del acento, un azul noche y el lavanda y rosa de las flores del hero: el footer cierra la página con la misma luz con la que empieza.
const gradientColors = ["#101a3d", "#2a438d", "#5c6fc4", "#f2a7c6"];

function Credits() {
  const { prefix, people } = landing.footer.credits;
  return (
    <p className="text-[15px] text-bg/70">
      {prefix}{" "}
      {people.map((person, index) => (
        <Fragment key={person.name}>
          {index > 0 && " & "}
          {person.url ? (
            <a
              href={person.url}
              target="_blank"
              rel="noreferrer"
              className="font-display text-bg transition-opacity duration-150 hover:opacity-70"
            >
              {person.name}
            </a>
          ) : (
            <span className="font-display text-bg">{person.name}</span>
          )}
        </Fragment>
      ))}
    </p>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="px-2 pb-2 sm:px-3 sm:pb-3">
      <div className="relative isolate overflow-hidden rounded-xl bg-accent px-6 pt-10 text-bg sm:px-10">
        <StaticMeshGradient
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ width: "100%", height: "100%" }}
          colors={gradientColors}
          positions={2}
          waveX={1}
          waveXShift={0.6}
          waveY={1}
          waveYShift={0.21}
          mixing={0.6}
          grainMixer={0}
          grainOverlay={0.06}
          rotation={270}
        />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <nav className="flex gap-6 text-[15px]">
            <Link to="/docs" className="text-bg/90 hover:text-bg">
              Docs
            </Link>
            <a href={githubUrl} target="_blank" rel="noreferrer" className="text-bg/90 hover:text-bg">
              GitHub
            </a>
          </nav>
          <div className="flex flex-col gap-1.5 sm:items-end sm:text-right">
            <p className="text-[15px] text-bg/90">
              {landing.footer.note}, <span className="font-mono">{year}</span>
            </p>
            <Credits />
          </div>
        </div>
        <p
          aria-hidden="true"
          className="mx-auto mt-10 max-w-6xl translate-y-[0.2em] font-display text-[clamp(6rem,24vw,21rem)] leading-[0.75] tracking-[-0.06em]"
        >
          noter
        </p>
      </div>
    </footer>
  );
}
