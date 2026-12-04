import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { CommanderSection } from "@/features/landing/sections/CommanderSection";
import { FeaturesSection } from "@/features/landing/sections/FeaturesSection";
import { HeroSection } from "@/features/landing/sections/HeroSection";
import { PricingSection } from "@/features/landing/sections/PricingSection";

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <CommanderSection />
        <PricingSection />
      </main>
      <Footer />
    </>
  );
}
