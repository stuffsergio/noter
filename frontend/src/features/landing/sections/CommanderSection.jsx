import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";
import { SectionHeader } from "../SectionHeader";

function Keycap({ children, className }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-9 min-w-9 items-center justify-center rounded-sm border border-line border-b-[3px] bg-bg px-2.5 font-mono text-sm text-ink",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

function MenuList({ items, highlight = 0 }) {
  return (
    <ul className="w-60 rounded-lg border border-line bg-bg p-1.5 shadow-[0_12px_32px_-12px_rgba(5,5,5,0.18)]">
      {items.map((item, index) =>
        item === null ? (
          <li key={`sep-${index}`} className="my-1.5 h-px bg-line" />
        ) : (
          <li
            key={item.label ?? item}
            className={cn(
              "flex h-8 items-center justify-between rounded-sm px-2.5 text-[14px]",
              index === highlight && "bg-surface",
            )}
          >
            {item.label ?? item}
            {item.shortcut ? <span className="font-mono text-xs text-muted">{item.shortcut}</span> : null}
          </li>
        ),
      )}
    </ul>
  );
}

function Result({ step }) {
  if (step.id === "heading") {
    return (
      <p className="font-display text-4xl leading-tight tracking-tight">{step.input.replace(/^#\s/, "")}</p>
    );
  }
  if (step.id === "slash") {
    return (
      <div>
        <p className="text-[16px]">
          /<span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[0.15em] bg-accent" />
        </p>
        <div className="mt-2">
          <MenuList items={step.menu} />
        </div>
      </div>
    );
  }
  if (step.id === "code") {
    return (
      <pre className="overflow-x-auto rounded-md bg-[#f7f7f7] p-5 font-mono text-[14px] leading-relaxed">
        <span className="text-muted">{step.sample.comment}</span>
        {"\n"}
        <span className="text-accent">const</span> {step.sample.name} ={" "}
        <span className="text-success">{step.sample.value}</span>;
      </pre>
    );
  }
  return (
    <div>
      <p className="text-[16px] leading-relaxed">
        {step.sample.before}
        <span className="rounded-[3px] bg-accent/15">{step.sample.word}</span>
        {step.sample.after}
      </p>
      <div className="mt-2 ml-24">
        <MenuList items={step.menu} highlight={4} />
      </div>
    </div>
  );
}

export function CommanderSection() {
  const { commander } = landing;
  const reduce = useReducedMotion();
  const [activeId, setActiveId] = useState(commander.steps[0].id);
  const active = commander.steps.find((step) => step.id === activeId);

  return (
    <section id="como-usar" className="flex min-h-screen scroll-mt-24 items-center bg-surface px-5 py-24 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeader number={commander.number} title={commander.title} aside={commander.caption} />

        <div className="mt-12 grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div role="tablist" aria-label={commander.title} className="flex flex-col gap-2">
            {commander.steps.map((step) => {
              const selected = step.id === activeId;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  id={`gesto-${step.id}`}
                  aria-selected={selected}
                  aria-controls="gesto-panel"
                  onClick={() => setActiveId(step.id)}
                  className={cn(
                    "flex items-center gap-4 rounded-lg px-4 py-4 text-left transition-colors duration-150",
                    selected ? "bg-bg ring-1 ring-black/5" : "hover:bg-bg/60",
                  )}
                >
                  <span className="flex w-32 shrink-0 items-center gap-1.5">
                    <Keycap className={cn(selected && "border-accent/40 text-accent")}>{step.key}</Keycap>
                    {step.hint ? <span className="text-sm text-muted">{step.hint}</span> : null}
                  </span>
                  <span className={cn("text-[16px]", selected ? "text-ink" : "text-ink/65")}>{step.text}</span>
                </button>
              );
            })}
            <Link
              to="/docs"
              className="mt-4 inline-flex h-11 items-center self-start rounded-full border border-line bg-bg px-5 font-display transition-colors duration-150 hover:border-ink/30"
            >
              {commander.cta}
            </Link>
          </div>

          <div
            id="gesto-panel"
            role="tabpanel"
            aria-labelledby={`gesto-${active.id}`}
            className="min-h-[380px] rounded-xl bg-bg p-6 ring-1 ring-black/5 sm:p-10"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="text-sm text-muted">{commander.typed}</p>
                <p className="mt-2 font-mono text-[15px] text-ink">{active.input}</p>
                <div className="my-7 h-px bg-line" />
                <p className="text-sm text-muted">{commander.result}</p>
                <div className="mt-4">
                  <Result step={active} />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
