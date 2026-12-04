import { Fragment, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronIcon, FileIcon, FilterIcon, FolderIcon, SearchIcon } from "@/components/icons/Icons";
import { landing } from "@/content/landing";
import { cn } from "@/lib/cn";

// Basado en el "File explorer" de designme.dev (licencia MIT), rehecho en JSX con los tokens de noter.

const STATUS_TONE = { edited: "text-accent", new: "text-success" };

const hasChange = (node) => Boolean(node.status) || Boolean(node.children?.some(hasChange));
const countChanged = (nodes) =>
  nodes.reduce((sum, node) => sum + (node.children ? countChanged(node.children) : node.status ? 1 : 0), 0);
const matches = (node, query) =>
  !query || node.name.toLowerCase().includes(query) || Boolean(node.children?.some((child) => matches(child, query)));

// Explorador de notas de la tesela de carpetas: buscar, filtrar las que tienen cambios, abrir carpetas y elegir una nota.
export function FileExplorer() {
  const { tree, explorer } = landing.features;
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(explorer.defaultOpen);
  const [selected, setSelected] = useState(explorer.defaultSelected);
  const [text, setText] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const query = text.trim().toLowerCase();

  function toggleFolder(path) {
    setOpen((current) => (current.includes(path) ? current.filter((item) => item !== path) : [...current, path]));
  }

  function branch(nodes, parent, depth) {
    return nodes
      .filter((node) => matches(node, query) && (!onlyChanged || hasChange(node)))
      .map((node) => {
        const path = parent ? `${parent}/${node.name}` : node.name;
        const folder = Boolean(node.children);
        // Al buscar o filtrar se abren todas las carpetas para que se vea lo que coincide.
        const isOpen = folder && (open.includes(path) || Boolean(query) || onlyChanged);
        const isSelected = !folder && path === selected;
        const status = node.status ? explorer.status[node.status] : null;

        return (
          <Fragment key={path}>
            <button
              type="button"
              aria-expanded={folder ? isOpen : undefined}
              aria-current={isSelected ? "true" : undefined}
              onClick={() => (folder ? toggleFolder(path) : setSelected(path))}
              style={{ paddingLeft: 8 + depth * 18 }}
              className={cn(
                "flex h-9 w-full items-center gap-2 rounded-md pr-2 text-left text-[15px] transition-colors duration-150",
                isSelected ? "bg-accent/8 text-ink" : "text-ink/75 hover:bg-surface hover:text-ink",
              )}
            >
              <span className="grid w-4 shrink-0 place-items-center text-muted">
                {folder && (
                  <ChevronIcon className={cn("size-3.5 transition-transform duration-200", isOpen && "rotate-90")} />
                )}
              </span>
              {folder ? (
                <FolderIcon className="size-4 shrink-0 text-muted" />
              ) : (
                <FileIcon className="size-4 shrink-0 text-muted" />
              )}
              <span className="min-w-0 flex-1 truncate">{node.name}</span>
              {status ? (
                <span
                  aria-label={status.label}
                  title={status.label}
                  className={cn("w-4 shrink-0 text-right text-xs font-medium", STATUS_TONE[node.status])}
                >
                  {status.letter}
                </span>
              ) : folder && hasChange(node) ? (
                <span aria-hidden="true" className="grid w-4 shrink-0 place-items-center justify-items-end">
                  <span className="size-1.5 rounded-full bg-accent" />
                </span>
              ) : null}
            </button>
            {folder && (
              <div
                inert={!isOpen}
                className={cn(
                  "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="min-h-0 overflow-hidden">{branch(node.children, path, depth + 1)}</div>
              </div>
            )}
          </Fragment>
        );
      });
  }

  const rows = branch(tree, "", 0);
  const footer = onlyChanged ? explorer.summary(countChanged(tree)) : selected.split("/").join(" / ");

  return (
    <div className="w-full rounded-lg bg-bg p-4 ring-1 ring-black/5">
      <div className="flex items-center gap-1 border-b border-line/70 pb-4">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md bg-surface px-3 text-muted">
          <SearchIcon className="size-4 shrink-0" />
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={explorer.placeholder}
            aria-label={explorer.placeholder}
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
          />
        </label>
        <button
          type="button"
          aria-pressed={onlyChanged}
          aria-label={explorer.onlyChanged}
          title={explorer.onlyChanged}
          onClick={() => setOnlyChanged((value) => !value)}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-md transition-colors duration-150",
            onlyChanged ? "bg-accent/10 text-accent" : "text-muted hover:bg-surface hover:text-ink",
          )}
        >
          <FilterIcon className="size-4" />
        </button>
      </div>

      {rows.length ? (
        <div className="py-2">{rows}</div>
      ) : (
        <div className="flex flex-col items-center px-4 py-8 text-center">
          <p className="font-display text-[15px]">{explorer.emptyTitle}</p>
          <p className="mt-1 max-w-64 text-sm break-words text-muted">{explorer.empty(text.trim())}</p>
          <button
            type="button"
            onClick={() => setText("")}
            className="mt-4 h-9 rounded-full border border-line px-4 text-sm transition-colors duration-150 hover:border-ink/30"
          >
            {explorer.clear}
          </button>
        </div>
      )}

      <div className="border-t border-line/70 pt-3 text-[13px] text-muted">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={footer}
            initial={{ opacity: 0, y: reduce ? 0 : 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -3 }}
            transition={{ duration: 0.15 }}
            className="truncate"
          >
            {footer}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
