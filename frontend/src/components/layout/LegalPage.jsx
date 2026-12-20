import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

const LINK =
  "text-ink underline decoration-line underline-offset-[3px] transition-colors duration-150 hover:decoration-ink";

export function LegalLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
    </a>
  );
}

export function LegalPage({ title, lead, children }) {
  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-[42rem] px-5 pt-32 pb-28 sm:px-6 lg:pt-40">
        <h1 className="font-display text-[2.5rem] leading-[1.05] tracking-[-0.03em] text-balance text-ink md:text-[3.25rem]">
          {title}
        </h1>
        <p className="mt-5 text-xl leading-[1.6] text-pretty text-ink/45">{lead}</p>
        <div className="mt-12 border-t border-line pt-2">{children}</div>
      </main>
      <Footer />
    </>
  );
}

export function LegalSection({ title, children }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-[1.625rem] leading-[1.2] tracking-[-0.02em] text-ink">{title}</h2>
      <div className="mt-4 space-y-4 text-[17px] leading-[1.75] text-pretty text-ink/80">{children}</div>
    </section>
  );
}
