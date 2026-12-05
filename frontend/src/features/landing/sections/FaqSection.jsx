import { SplitAccordion } from "@/components/uibrik/split-accordion/SplitAccordion";
import { landing } from "@/content/landing";
import { SectionHeader } from "../SectionHeader";

export function FaqSection() {
  const { faq } = landing;
  return (
    <section id="faq" className="flex min-h-screen scroll-mt-24 items-center px-5 py-24 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeader title={faq.title} subtitle={faq.subtitle} aside={faq.caption} />
        <SplitAccordion
          items={faq.items.map(({ question, answer }) => ({ title: question, content: answer }))}
          className="mx-auto mt-16 max-w-3xl"
        />
      </div>
    </section>
  );
}
