import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { useLenis } from "lenis/react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { CommanderSection } from "@/features/landing/sections/CommanderSection";
import { FaqSection } from "@/features/landing/sections/FaqSection";
import { FeaturesSection } from "@/features/landing/sections/FeaturesSection";
import { HeroSection } from "@/features/landing/sections/HeroSection";
import { PricingSection } from "@/features/landing/sections/PricingSection";
import { scrollToWaitlist } from "@/features/landing/scroll";

// Orden de las secciones: se reordenan cambiando este array.
const sections = [HeroSection, FeaturesSection, CommanderSection, PricingSection, FaqSection];

// Al llegar desde otra página (por ejemplo, desde la navbar de /docs): se va a la sección del enlace
// (#features…), al formulario de la lista de espera o arriba del todo. Al recargar o volver atrás
// (POP) se respeta la posición que deje el navegador.
function useArrival() {
  const lenis = useLenis();
  const { hash, state } = useLocation();
  const navigation = useNavigationType();
  const done = useRef(false);

  useEffect(() => {
    if (!lenis || done.current || navigation === "POP") return undefined;
    const frame = requestAnimationFrame(() => {
      done.current = true;
      lenis.resize(); // la página nueva puede ser más alta que la anterior: Lenis aún no lo sabe
      const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      lenis.scrollTo(target ?? 0, { immediate: true, force: true });
      if (state?.waitlist) scrollToWaitlist();
    });
    return () => cancelAnimationFrame(frame);
  }, [lenis, hash, state, navigation]);
}

export default function LandingPage() {
  useArrival();
  return (
    <>
      <Navbar />
      <main>
        {sections.map((Section, index) => (
          <Section key={index} />
        ))}
      </main>
      <Footer />
    </>
  );
}
