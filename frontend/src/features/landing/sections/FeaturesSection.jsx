import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChevronIcon,
  CloudCheckIcon,
  FileIcon,
  FolderIcon,
  LockIcon,
} from "@/components/icons/Icons";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";
import { CollabCard } from "../CollabCard";
import { SectionHeader } from "../SectionHeader";

const ease = [0.22, 1, 0.36, 1];

function Tile({ item, className, children }) {
  return (
    <article className={cn("flex flex-col rounded-xl bg-surface p-6 sm:p-8", className)}>
      <h3 className="font-display text-xl tracking-tight sm:text-2xl">{item.title}</h3>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink/65">{item.description}</p>
      <div className="mt-8 flex flex-1 items-end">{children}</div>
    </article>
  );
}

// Árbol de carpetas de verdad: se puede abrir y cerrar cada carpeta.
function FolderTree() {
  const { tree } = landing.features;
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(() => new Set([tree[0].name, tree[1].name]));
  const [selected, setSelected] = useState(tree[0].docs[0]);
  const [tabs, setTabs] = useState([tree[0].docs[0], tree[0].docs[1]]);

  function select(doc) {
    setSelected(doc);
    setTabs((current) => (current.includes(doc) ? current : [...current.slice(-2), doc]));
  }

  function toggle(name) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  return (
    <div className="w-full overflow-hidden rounded-lg bg-bg ring-1 ring-black/5">
      <div className="flex h-11 items-center gap-1 overflow-hidden border-b border-line px-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setSelected(tab)}
            className={cn(
              "h-8 shrink-0 rounded-md px-3 text-[13px] transition-colors duration-150",
              tab === selected ? "border border-line text-ink" : "text-muted hover:text-ink",
            )}
          >
            {tab}
          </button>
        ))}
      </div>
      <ul className="p-3 text-[15px]">
        {tree.map((folder) => {
          const isOpen = open.has(folder.name);
          return (
            <li key={folder.name}>
              <button
                type="button"
                onClick={() => toggle(folder.name)}
                aria-expanded={isOpen}
                className="flex h-10 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-surface"
              >
                <ChevronIcon
                  className={cn("size-4 text-muted transition-transform duration-150", isOpen && "rotate-90")}
                />
                <FolderIcon className="size-[18px] text-muted" />
                <span className="flex-1">{folder.name}</span>
                <span className="font-mono text-xs text-muted">{folder.docs.length}</span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.ul
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.3, ease }}
                    className="overflow-hidden"
                  >
                    {folder.docs.map((doc) => (
                      <li key={doc}>
                        <button
                          type="button"
                          onClick={() => select(doc)}
                          className={cn(
                            "flex h-9 w-full items-center gap-2 rounded-md pr-2 pl-10 text-left",
                            selected === doc ? "bg-accent/8 text-accent" : "text-ink/80 hover:bg-surface",
                          )}
                        >
                          <FileIcon className="size-4 opacity-70" />
                          {doc}
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </div>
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
        <SectionHeader number={features.number} title={features.title} aside={features.problem} />
        <div className="mt-12 grid gap-3 md:grid-cols-5">
          <Tile item={byId.folders} className="md:col-span-3 md:row-span-2">
            <FolderTree />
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
