type JsonNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: JsonNode[];
};

const MARK_ORDER = ["link", "bold", "italic", "strike", "underline", "code"];

function escapeText(value: string) {
  return value.replace(/\\/g, "\\\\");
}

function wrapMarks(text: string, marks: JsonNode["marks"]) {
  if (!marks?.length) return text;
  const sorted = [...marks].sort(
    (left, right) => MARK_ORDER.indexOf(right.type) - MARK_ORDER.indexOf(left.type),
  );
  let out = escapeText(text);
  for (const mark of sorted) {
    if (mark.type === "bold") out = `**${out}**`;
    else if (mark.type === "italic") out = `*${out}*`;
    else if (mark.type === "strike") out = `~~${out}~~`;
    else if (mark.type === "underline") out = `<u>${out}</u>`;
    else if (mark.type === "code") out = `\`${out}\``;
    else if (mark.type === "link") {
      const href = String(mark.attrs?.href ?? "").replace(/[()]/g, "\\$&");
      out = `[${out}](${href})`;
    }
  }
  return out;
}

function indentBlock(text: string, spaces: number) {
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line) => (line ? `${pad}${line}` : ""))
    .join("\n");
}

function blockquoteBody(lines: string[]) {
  return lines
    .join("\n")
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
}

function renderChildren(nodes: JsonNode[] | undefined, depth: number, ordered = false, index = 1) {
  const parts: string[] = [];
  if (!nodes) return "";
  for (const node of nodes) {
    const piece = renderNode(node, depth, ordered, index);
    if (piece) parts.push(piece);
    if (ordered && node.type === "listItem") index += 1;
  }
  return parts.join("\n");
}

function renderInline(nodes: JsonNode[] | undefined) {
  if (!nodes?.length) return "";
  const parts: string[] = [];
  for (const node of nodes) {
    if (node.type === "text" && typeof node.text === "string") {
      parts.push(wrapMarks(node.text, node.marks));
    } else if (node.type === "hardBreak") {
      parts.push("  \n");
    } else if (node.content) {
      parts.push(renderInline(node.content));
    }
  }
  return parts.join("");
}

function listItemLines(node: JsonNode, depth: number, marker: string) {
  const paragraphs: string[] = [];
  const nested: JsonNode[] = [];
  for (const child of node.content ?? []) {
    if (child.type === "paragraph" || child.type === "heading") {
      paragraphs.push(renderInline(child.content));
    } else if (
      child.type === "bulletList" ||
      child.type === "orderedList" ||
      child.type === "taskList"
    ) {
      nested.push(child);
    } else {
      const block = renderNode(child, depth + 1);
      if (block) paragraphs.push(block);
    }
  }
  const head = paragraphs.shift() ?? "";
  const lines = [`${marker}${head}`];
  for (const rest of paragraphs) {
    lines.push(`${" ".repeat(marker.length)}${rest}`);
  }
  const body = lines.join("\n");
  const below = nested.map((child) => renderNode(child, depth + 1)).filter(Boolean).join("\n");
  if (!below) return body;
  return `${body}\n${indentBlock(below, 2)}`;
}

function renderNode(node: JsonNode, depth = 0, ordered = false, index = 1): string {
  const type = node.type ?? "";
  if (type === "paragraph") {
    const text = renderInline(node.content);
    return text;
  }
  if (type === "heading") {
    const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)));
    return `${"#".repeat(level)} ${renderInline(node.content)}`;
  }
  if (type === "blockquote") {
    return blockquoteBody([renderChildren(node.content, depth)]);
  }
  if (type === "codeBlock") {
    const language = String(node.attrs?.language ?? "").trim();
    const code = (node.content ?? [])
      .map((child) => child.text ?? "")
      .join("")
      .replace(/\n$/, "");
    return `\`\`\`${language}\n${code}\n\`\`\``;
  }
  if (type === "horizontalRule") return "---";
  if (type === "bulletList") {
    const items = (node.content ?? [])
      .map((item) => listItemLines(item, depth, "- "))
      .filter(Boolean);
    return indentBlock(items.join("\n"), depth > 0 ? 0 : 0);
  }
  if (type === "orderedList") {
    let n = Number(node.attrs?.start ?? 1);
    const items = (node.content ?? []).map((item) => {
      const line = listItemLines(item, depth, `${n}. `);
      n += 1;
      return line;
    });
    return items.join("\n");
  }
  if (type === "taskList") {
    const items = (node.content ?? [])
      .filter((child) => child.type === "taskItem")
      .map((item) => {
        const checked = Boolean(item.attrs?.checked);
        return listItemLines(item, depth, checked ? "- [x] " : "- [ ] ");
      });
    return items.join("\n");
  }
  if (type === "listItem" || type === "taskItem") {
    return listItemLines(node, depth, "- ");
  }
  if (node.content) return renderChildren(node.content, depth);
  return "";
}

export function tiptapToMarkdown(document: unknown) {
  const root = document as JsonNode;
  if (root?.type !== "doc") return "";
  const blocks = (root.content ?? [])
    .map((node) => renderNode(node))
    .filter((block) => block !== undefined);
  return `${blocks.join("\n\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}