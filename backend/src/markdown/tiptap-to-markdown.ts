type JsonNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: JsonNode[];
};

const MARK_ORDER = ["link", "bold", "italic", "strike", "underline", "code"];

function escapeInlinePlain(text: string, atLineStart: boolean) {
  let out = text.replace(/</g, "\\<");
  if (atLineStart) {
    out = out.replace(/^(#{1,6})(?=\s)/, "\\$1");
    out = out.replace(/^(\d{1,9})([.)])(?=\s)/, "\\$1\\$2");
    out = out.replace(/^([-*+])(?=\s)/, "\\$1");
  }
  out = out.replace(/(?<!\\)(\*|_)(?=\S)/g, "\\$1");
  out = out.replace(/(?<=\S)(\*|_)(?!\\)/g, "\\$1");
  return out;
}

function inlineCodeFence(text: string) {
  let fence = "`";
  while (text.includes(fence)) fence += "`";
  return fence;
}

function wrapMarks(text: string, marks: JsonNode["marks"], atLineStart: boolean) {
  if (!marks?.length) return escapeInlinePlain(text, atLineStart);
  const leading = text.match(/^\s*/)?.[0] ?? "";
  const trailing = text.match(/\s*$/)?.[0] ?? "";
  const core = text.slice(leading.length, text.length - trailing.length);
  if (!core) return escapeInlinePlain(text, atLineStart);

  const sorted = [...marks].sort(
    (left, right) => MARK_ORDER.indexOf(right.type) - MARK_ORDER.indexOf(left.type),
  );
  let out = core;
  if (!marks.some((mark) => mark.type === "code")) {
    out = escapeInlinePlain(out, atLineStart && !leading);
  }
  for (const mark of sorted) {
    if (mark.type === "bold") out = `**${out}**`;
    else if (mark.type === "italic") out = `*${out}*`;
    else if (mark.type === "strike") out = `~~${out}~~`;
    else if (mark.type === "underline") out = `<u>${out}</u>`;
    else if (mark.type === "code") {
      const fence = inlineCodeFence(out);
      out = `${fence}${out}${fence}`;
    } else if (mark.type === "link") {
      const href = String(mark.attrs?.href ?? "");
      const safeHref = href.replace(/[()]/g, "\\$&");
      out = `[${out}](${safeHref})`;
    }
  }
  return `${leading}${out}${trailing}`;
}

function renderInline(nodes: JsonNode[] | undefined, atLineStart = true) {
  if (!nodes?.length) return "";
  const parts: string[] = [];
  let lineStart = atLineStart;
  for (const node of nodes) {
    if (node.type === "text" && typeof node.text === "string") {
      parts.push(wrapMarks(node.text, node.marks, lineStart));
      lineStart = false;
    } else if (node.type === "hardBreak") {
      parts.push("  \n");
      lineStart = true;
    } else if (node.content) {
      parts.push(renderInline(node.content, lineStart));
      lineStart = false;
    }
  }
  return parts.join("");
}

function indentEveryLine(text: string, spaces: number) {
  if (!spaces) return text;
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line) => (line.length ? `${pad}${line}` : ""))
    .join("\n");
}

function fenceFor(code: string) {
  let fence = "```";
  while (code.includes(fence)) fence += "`";
  return fence;
}

function fencedCodeBlock(language: string, code: string) {
  const fence = fenceFor(code);
  const lang = language ? language : "";
  return `${fence}${lang}\n${code}\n${fence}`;
}

function prefixBlockquote(text: string) {
  return text
    .split("\n")
    .map((line) => (line.length ? `> ${line}` : ">"))
    .join("\n");
}

function renderBlockquoteChildren(nodes: JsonNode[] | undefined) {
  const blocks: string[] = [];
  for (const node of nodes ?? []) {
    const piece = renderNode(node);
    if (piece) blocks.push(piece);
  }
  return blocks.map(prefixBlockquote).join("\n>\n");
}

function listItemBody(node: JsonNode, marker: string) {
  const width = marker.length;
  const blocks: string[] = [];
  const nested: JsonNode[] = [];

  for (const child of node.content ?? []) {
    if (child.type === "paragraph" || child.type === "heading") {
      blocks.push(renderInline(child.content));
    } else if (
      child.type === "bulletList" ||
      child.type === "orderedList" ||
      child.type === "taskList"
    ) {
      nested.push(child);
    } else {
      const block = renderNode(child);
      if (block) blocks.push(block);
    }
  }

  const lines: string[] = [];
  const first = blocks.shift() ?? "";
  lines.push(`${marker}${first}`);
  for (const block of blocks) {
    lines.push(indentEveryLine(block, width));
  }
  const body = lines.join("\n");

  const nestedMd = nested.map((child) => renderNode(child)).filter(Boolean).join("\n");
  if (!nestedMd) return body;
  return `${body}\n${indentEveryLine(nestedMd, width)}`;
}

function renderListItems(
  items: JsonNode[],
  markerForIndex: (index: number) => string,
) {
  return items
    .map((item, index) => listItemBody(item, markerForIndex(index)))
  .filter(Boolean)
    .join("\n");
}

function renderNode(node: JsonNode): string {
  const type = node.type ?? "";
  if (type === "paragraph") return renderInline(node.content, true);
  if (type === "heading") {
    const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)));
    return `${"#".repeat(level)} ${renderInline(node.content, true)}`;
  }
  if (type === "blockquote") return renderBlockquoteChildren(node.content);
  if (type === "codeBlock") {
    const language = String(node.attrs?.language ?? "").trim();
    const code = (node.content ?? []).map((child) => child.text ?? "").join("");
    return fencedCodeBlock(language, code);
  }
  if (type === "horizontalRule") return "---";
  if (type === "bulletList") {
    return renderListItems(node.content ?? [], () => "- ");
  }
  if (type === "orderedList") {
    let n = Number(node.attrs?.start ?? 1);
    return renderListItems(node.content ?? [], () => {
      const marker = `${n}. `;
      n += 1;
      return marker;
    });
  }
  if (type === "taskList") {
    const items = (node.content ?? []).filter((child) => child.type === "taskItem");
    return renderListItems(items, (index) => {
      const checked = Boolean(items[index]?.attrs?.checked);
      return checked ? "- [x] " : "- [ ] ";
    });
  }
  if (type === "listItem" || type === "taskItem") {
    return listItemBody(node, "- ");
  }
  if (node.content?.length) {
    return node.content.map((child) => renderNode(child)).filter(Boolean).join("\n\n");
  }
  return "";
}

export function tiptapToMarkdown(document: unknown) {
  const root = document as JsonNode;
  if (root?.type !== "doc") return "";
  const blocks = (root.content ?? [])
    .map((node) => renderNode(node))
    .filter((block) => block.length > 0);
  if (!blocks.length) return "\n";
  return `${blocks.join("\n\n")}\n`;
}