type JsonNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: JsonNode[];
};

const MARK_ORDER = ["link", "bold", "italic", "strike", "underline", "code"];

function isWordChar(char: string) {
  return /[A-Za-z0-9_]/.test(char);
}

function escapeInlinePlainLine(line: string, atLineStart: boolean) {
  let out = "";
  let lineStart = atLineStart;
  for (let i = 0; i < line.length; i += 1) {
    if (lineStart) {
      const rest = line.slice(i);
      const heading = rest.match(/^(#{1,6})(?=\s)/);
      if (heading) {
        out += `\\${heading[1]}`;
        i += heading[1]!.length - 1;
        lineStart = false;
        continue;
      }
      const ordered = rest.match(/^(\d{1,9})([.)])(?=\s)/);
      if (ordered) {
        out += `${ordered[1]}\\${ordered[2]}`;
        i += ordered[0]!.length - 1;
        lineStart = false;
        continue;
      }
      if (rest.startsWith(">")) {
        out += "\\>";
        lineStart = false;
        continue;
      }
      if (/^(-{3,}|_{3,}|\*{3,})$/.test(rest)) {
        out += `\\${rest}`;
        break;
      }
      if (rest.startsWith("```")) {
        out += "\\`\\`\\`";
        i += 2;
        lineStart = false;
        continue;
      }
      if (/^[-*+](?=\s)/.test(rest)) {
        out += `\\${rest[0]}`;
        lineStart = false;
        continue;
      }
      lineStart = false;
    }

    const char = line[i]!;
    const prev = i > 0 ? line[i - 1]! : " ";
    const next = i + 1 < line.length ? line[i + 1]! : " ";

    if (char === "&" && /^&(?:#?\w+);/.test(line.slice(i))) {
      out += "\\&";
      continue;
    }

    if (char === "\\") {
      const after = line[i + 1];
      if (after && /[\\`*_{}[\]()#+\-.!>|~]/.test(after)) {
        out += "\\\\";
        continue;
      }
      out += char;
      continue;
    }

    if (char === "<") {
      out += "\\<";
      continue;
    }

    if (char === ">" && prev === "/") {
      out += "\\>";
      continue;
    }

    if (char === "[" && next !== "]") {
      out += "\\[";
      continue;
    }

    if (char === "(" && prev === "]") {
      out += "\\(";
      continue;
    }

    if (char === "`") {
      out += "\\`";
      continue;
    }

    if (char === "~" && next === "~") {
      out += "\\~\\~";
      i += 1;
      continue;
    }

    if (char === "*") {
      const flanking = (prev !== " " && prev !== "\n") || (next !== " " && next !== "\n");
      if (flanking) out += "\\*";
      else out += char;
      continue;
    }

    if (char === "_") {
      if (isWordChar(prev) && isWordChar(next)) {
        out += char;
        continue;
      }
      const flanking = prev !== " " && next !== " ";
      if (flanking) out += "\\_";
      else out += char;
      continue;
    }

    out += char;
  }
  return out;
}

function escapeInlinePlain(text: string, atLineStart: boolean) {
  const parts = text.split("\n");
  return parts
    .map((line, index) => escapeInlinePlainLine(line, atLineStart && index === 0))
    .join("\n");
}

function inlineCodeFence(text: string) {
  let fence = "`";
  while (text.includes(fence)) fence += "`";
  return fence;
}

function formatLink(text: string, href: string) {
  const label = text.replace(/\\/g, "\\\\").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
  const url = href.trim();
  const wrapped = /[()\s]/.test(url) ? `<${url}>` : url;
  return `[${label}](${wrapped})`;
}

function wrapMarks(
  text: string,
  marks: JsonNode["marks"],
  atLineStart: boolean,
  nextText: string,
) {
  if (!marks?.length) return escapeInlinePlain(text, atLineStart);
  const leading = text.match(/^\s*/)?.[0] ?? "";
  const trailing = text.match(/\s*$/)?.[0] ?? "";
  const core = text.slice(leading.length, text.length - trailing.length);
  if (!core) return escapeInlinePlain(text, atLineStart);

  const sorted = [...marks].sort(
    (left, right) => MARK_ORDER.indexOf(right.type) - MARK_ORDER.indexOf(left.type),
  );
  const stickyBold =
    marks.some((mark) => mark.type === "bold") &&
    /[:;!?]$/.test(core) &&
    nextText &&
    /^[A-Za-z0-9]/.test(nextText.trimStart());

  const hasLink = marks.some((mark) => mark.type === "link");
  let out = core;
  if (!marks.some((mark) => mark.type === "code") && !hasLink) {
    out = escapeInlinePlain(out, atLineStart && !leading);
  }
  for (const mark of sorted) {
    if (mark.type === "bold") {
      out = stickyBold ? `<strong>${out}</strong>` : `**${out}**`;
    } else if (mark.type === "italic") out = `*${out}*`;
    else if (mark.type === "strike") out = `~~${out}~~`;
    else if (mark.type === "underline") out = `<u>${out}</u>`;
    else if (mark.type === "code") {
      const fence = inlineCodeFence(out);
      out = `${fence}${out}${fence}`;
    } else if (mark.type === "link") {
      out = formatLink(out, String(mark.attrs?.href ?? ""));
    }
  }
  return `${leading}${out}${trailing}`;
}

function peekNextText(nodes: JsonNode[] | undefined, fromIndex: number) {
  for (let i = fromIndex; i < (nodes?.length ?? 0); i += 1) {
    const node = nodes![i]!;
    if (node.type === "text" && node.text) return node.text;
    if (node.type === "hardBreak") return "\n";
  }
  return "";
}

function renderInline(nodes: JsonNode[] | undefined, atLineStart = true) {
  if (!nodes?.length) return "";
  const parts: string[] = [];
  let lineStart = atLineStart;
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index]!;
    if (node.type === "text" && typeof node.text === "string") {
      parts.push(
        wrapMarks(node.text, node.marks, lineStart, peekNextText(nodes, index + 1)),
      );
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

function listIndents(marker: string) {
  if (marker.startsWith("- [")) return { content: 2, nested: 2 };
  return { content: marker.length, nested: marker.length };
}

function listItemBody(node: JsonNode, marker: string) {
  const { content: contentIndent, nested: nestedIndent } = listIndents(marker);
  const paragraphs: string[] = [];
  const nested: JsonNode[] = [];
  const blocks: string[] = [];

  for (const child of node.content ?? []) {
    if (child.type === "paragraph") {
      paragraphs.push(renderInline(child.content));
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
  const first = paragraphs.shift() ?? "";
  lines.push(`${marker}${first}`);
  for (const paragraph of paragraphs) {
    lines.push("");
    lines.push(indentEveryLine(paragraph, contentIndent));
  }
  for (const block of blocks) {
    lines.push(indentEveryLine(block, contentIndent));
  }
  const body = lines.join("\n");

  const nestedMd = nested.map((child) => renderNode(child)).filter(Boolean).join("\n");
  if (!nestedMd) return body;
  return `${body}\n${indentEveryLine(nestedMd, nestedIndent)}`;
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