import { CloudCheckIcon, LockIcon } from "@/components/icons/Icons";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";
import { CollabCard } from "../CollabCard";
import { FileExplorer } from "../FileExplorer";
import { SectionHeader } from "../SectionHeader";

function Tile({ item, className, children }) {
  return (
    <article className={cn("flex flex-col rounded-xl bg-surface p-6 sm:p-8", className)}>
      <h3 className="font-display text-xl tracking-tight sm:text-2xl">{item.title}</h3>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink/65">{item.description}</p>
      <div className="mt-8 flex flex-1 items-end">{children}</div>
    </article>
  );
}

function SafeCard() {
  const { privacy } = landing.features;
  return (
    <div className="w-full space-y-2">
      <div className="flex items-center gap-3 rounded-lg bg-bg px-4 py-3 ring-1 ring-black/5">
        <CloudCheckIcon className="size-5 text-success" />
        <span className="flex-1 text-[15px]">{landing.demo.saved}</span>
        <span className="font-mono text-xs text-muted">hace 2 s</span>
      </div>
      <div className="flex items-center gap-3 rounded-lg bg-bg px-4 py-3 ring-1 ring-black/5">
        <LockIcon className="size-5 text-accent" />
        <span className="flex-1 text-[15px] text-ink/65">{privacy.label}</span>
        <span className="text-[15px]">{privacy.value}</span>
      </div>
    </div>
  );
}

export function FeaturesSection() {
  const { features } = landing;
  const byId = Object.fromEntries(features.items.map((item) => [item.id, item]));

  return (
    <section id="features" className="flex min-h-screen scroll-mt-24 items-center px-5 py-24 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <SectionHeader title={features.title} subtitle={features.subtitle} aside={features.problem} />
        <div className="mt-16 grid gap-3 md:grid-cols-5">
          <Tile item={byId.folders} className="md:col-span-3 md:row-span-2">
            <FileExplorer />
          </Tile>
          <Tile item={byId.safe} className="md:col-span-2">
            <SafeCard />
          </Tile>
          <Tile item={byId.share} className="md:col-span-2">
            <CollabCard />
          </Tile>
        </div>
      </div>
    </section>
  );
}
