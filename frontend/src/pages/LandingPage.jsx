import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { CommanderSection } from "@/features/landing/sections/CommanderSection";
import { FaqSection } from "@/features/landing/sections/FaqSection";
import { FeaturesSection } from "@/features/landing/sections/FeaturesSection";
import { HeroSection } from "@/features/landing/sections/HeroSection";
import { PricingSection } from "@/features/landing/sections/PricingSection";

// Orden de las secciones: se reordenan cambiando este array.
const sections = [HeroSection, FeaturesSection, CommanderSection, PricingSection, FaqSection];

export default function LandingPage() {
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
