import { Fragment } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { slugify } from "./parse";

function hastText(node) {
  if (!node) return "";
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(hastText).join("");
}

// Código en línea que es una tecla o un atajo se pinta como tecla: `Ctrl+B`, `Escape`, `#`, `/`…
// El resto (`/editor`, `x`) sigue siendo código.
const KEY_WORD = /^(Ctrl|Cmd|Shift|Alt|Option|Enter|Escape|Esc|Tab)$/;
const MARKDOWN_TOKENS = new Set(["#", "##", "###", "/", "-", "*", "1.", "[ ]", "[x]", ">", "---"]);

function keysOf(text) {
  if (MARKDOWN_TOKENS.has(text) || /^[A-Z]$/.test(text) || KEY_WORD.test(text)) return [text];
  const parts = text.split("+");
  if (parts.length > 1 && parts.at(-1) && parts.slice(0, -1).every((part) => KEY_WORD.test(part))) return parts;
  return null;
}

function Keys({ keys }) {
  return (
    <kbd className="inline-flex items-center gap-1 align-[0.05em] whitespace-nowrap">
      {keys.map((key, index) => (
        <Fragment key={index}>
          {index > 0 && <span className="text-[0.8em] text-muted">+</span>}
          <kbd className="inline-flex h-[1.55em] min-w-[1.55em] items-center justify-center rounded-[6px] border border-line border-b-2 bg-bg px-1.5 font-mono text-[0.78em] leading-none text-ink">
            {key}
          </kbd>
        </Fragment>
      ))}
    </kbd>
  );
}

const components = {
  h2({ node, children }) {
    return <h2 id={slugify(hastText(node))}>{children}</h2>;
  },
  h3({ node, children }) {
    return <h3 id={slugify(hastText(node))}>{children}</h3>;
  },
  code({ className, children }) {
    const text = String(children);
    const keys = !className && !text.includes("\n") ? keysOf(text) : null;
    return keys ? <Keys keys={keys} /> : <code className={className}>{children}</code>;
  },
};

const inline = { ...components, p: ({ children }) => children };

export function DocsMarkdown({ children, inline: isInline = false }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={isInline ? inline : components}>
      {children}
    </ReactMarkdown>
  );
}
