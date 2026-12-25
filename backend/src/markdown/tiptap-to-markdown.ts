type JsonNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: JsonNode[];
};

type InlineSegment = {
  text: string;
  marks?: JsonNode["marks"];
};

const MARK_ORDER = ["link", "bold", "italic", "strike", "underline", "code"];

function isWordChar(char: string) {
  if (!char) return false;
  return /[\p{L}\p{N}_]/u.test(char);
}

function lineStartIndex(fullText: string, index: number) {
  return index === 0 || fullText[index - 1] === "\n";
}

function escapePlainRange(
  fullText: string,
  start: number,
  end: number,
  headingContent: boolean,
) {
  let out = "";
  let index = start;
  while (index < end) {
    const lineStart = lineStartIndex(fullText, index);
    const lineSlice = fullText.slice(index, end);
    const lineEndIndex = lineSlice.indexOf("\n");
    const line = lineEndIndex === -1 ? lineSlice : lineSlice.slice(0, lineEndIndex);
    const atLineStartInSlice = index === start || lineStart;

    if (atLineStartInSlice) {
      const heading = line.match(/^(#{1,6})(?=\s|$)/);
      if (heading) {
        out += `\\${heading[1]}`;
        index += heading[1]!.length;
        continue;
      }
      const ordered = line.match(/^(\d{1,9})([.)])(?=\s|$)/);
      if (ordered) {
        out += `${ordered[1]}\\${ordered[2]}`;
        index += ordered[0]!.length;
        continue;
      }
      if (line.startsWith(">")) {
        out += "\\>";
        index += 1;
        continue;
      }
      if (line.startsWith("---")) {
        out += "\\---";
        index += 3;
        continue;
      }
      if (line.startsWith("===")) {
        out += "\\===";
        index += 3;
        continue;
      }
      if (/^(-{3,}|={3,}|`{3,}|~{3,})$/.test(line)) {
        out += `\\${line}`;
        index += line.length;
        continue;
      }
      if (/^#+$/.test(line)) {
        out += line.replace(/#/g, "\\#");
        index += line.length;
        continue;
      }
      if (/^[-*+]$/.test(line) || /^\*\*$/.test(line)) {
        out += `\\${line}`;
        index += line.length;
        continue;
      }
      if (line.startsWith("```")) {
        out += "\\`\\`\\`";
        index += 3;
        continue;
      }
      if (/^[-*+](?=\s|$)/.test(line)) {
        out += `\\${line[0]}`;
        index += 1;
        continue;
      }
    }

    const char = fullText[index]!;
    const prev = index > 0 ? fullText[index - 1]! : "\n";
    const next = index + 1 < end ? fullText[index + 1]! : "\n";
    const tail = fullText.slice(index, end);
    const lineEnd = next === "\n";

    if (char === "#" && prev === " ") {
      out += "\\#";
      index += 1;
      continue;
    }

    if (char === "&") {
      const entity = tail.match(/^&(#?\w+);/);
      if (entity) {
        out += entity[0]!.replace(/&/g, "&amp;");
        index += entity[0]!.length;
        continue;
      }
    }

    if (char === "\\") {
      out += "\\\\";
      index += 1;
      continue;
    }

    if (char === "<") {
      out += "&lt;";
      index += 1;
      continue;
    }
    if (char === ">") {
      out += "&gt;";
      index += 1;
      continue;
    }

    if (char === "!" && next === "[") {
      out += "\\!";
      index += 1;
      continue;
    }

    if (char === "|" && lineStart) {
      out += "\\|";
      index += 1;
      continue;
    }

    if (char === "[" && next !== "]") {
      out += "\\[";
      index += 1;
      continue;
    }
    if (char === "(" && prev === "]") {
      out += "\\(";
      index += 1;
      continue;
    }
    if (char === "`") {
      out += "\\`";
      index += 1;
      continue;
    }
    if (char === "~" && next === "~") {
      out += "\\~\\~";
      index += 2;
      continue;
    }

    if (char === "*") {
      const prevStar = prev === "*";
      const nextStar = next === "*";
      if (prevStar || nextStar || lineEnd) out += "\\*";
      else if (
        (prev !== " " && prev !== "\n") ||
        (next !== " " && next !== "\n")
      ) {
        out += "\\*";
      } else out += char;
      index += 1;
      continue;
    }

    if (char === "_") {
      if (prev === "_" || next === "_") out += "\\_";
      else if (isWordChar(prev) && isWordChar(next)) out += char;
      else out += "\\_";
      index += 1;
      continue;
    }

    out += char;
    index += 1;
  }
  return out;
}

function preserveSignificantSpaces(text: string, atParagraphEdge: boolean) {
  if (!text.length) return text;
  if (!text.trim()) return text.replace(/ /g, "\u00a0");
  let out = text;
  if (atParagraphEdge && /^ +/.test(out)) {
    out = out.replace(/^ +/g, (spaces) => "\u00a0".repeat(spaces.length));
  }
  return out.replace(/ +$/g, (spaces) => "\u00a0".repeat(spaces.length));
}

function collectInlineSegments(
  nodes: JsonNode[] | undefined,
  segments: InlineSegment[],
) {
  for (const node of nodes ?? []) {
    if (node.type === "text" && typeof node.text === "string") {
      segments.push({ text: node.text, marks: node.marks });
    } else if (node.type === "hardBreak") {
      segments.push({ text: "\n" });
    } else if (node.content) {
      collectInlineSegments(node.content, segments);
    }
  }
}

function serializeInline(segments: InlineSegment[], headingContent = false) {
  const fullText = segments.map((segment) => segment.text).join("");
  let offset = 0;
  const parts: string[] = [];
  for (const segment of segments) {
    if (segment.text === "\n" && !segment.marks?.length) {
      parts.push("  \n");
      offset += 1;
      continue;
    }
    const length = segment.text.length;
    const isCode = segment.marks?.some((mark) => mark.type === "code");
    const hasLink = segment.marks?.some((mark) => mark.type === "link");
    const escaped = isCode
      ? segment.text
      : hasLink
        ? escapeLinkLabel(segment.text)
        : escapePlainRange(fullText, offset, offset + length, headingContent);
    offset += length;
    parts.push(wrapMarks(escaped, segment.marks, peekMarksText(segments, offset)));
  }
  return parts.join("");
}

function peekMarksText(segments: InlineSegment[], fromOffset: number) {
  let offset = 0;
  for (const segment of segments) {
    if (offset >= fromOffset) {
      if (segment.text) return segment.text;
      if (segment.text === "\n") return "\n";
    }
    offset += segment.text.length;
  }
  return "";
}

function inlineCodeFence(text: string) {
  let fence = "`";
  while (text.includes(fence)) fence += "`";
  return fence;
}

function escapeLinkLabel(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/\[/g, "\\[").replace(/\]/g, "\\]");
}

function formatLink(text: string, href: string) {
  const url = href.trim();
  const wrapped = /[()\s]/.test(url) ? `<${url}>` : url;
  return `[${text}](${wrapped})`;
}

function wrapMarks(text: string, marks: JsonNode["marks"], nextText: string) {
  if (!marks?.length) return text;
  const leading = text.match(/^\s*/)?.[0] ?? "";
  const trailing = text.match(/\s*$/)?.[0] ?? "";
  const core = text.slice(leading.length, text.length - trailing.length);
  if (!core) return text;

  const sorted = [...marks].sort(
    (left, right) => MARK_ORDER.indexOf(right.type) - MARK_ORDER.indexOf(left.type),
  );
  const stickyBold =
    marks.some((mark) => mark.type === "bold") &&
    /[:;!?]$/.test(core) &&
    nextText &&
    /^[\p{L}\p{N}]/u.test(nextText.trimStart());

  const hasLink = marks.some((mark) => mark.type === "link");
  let out = hasLink || marks.some((mark) => mark.type === "code") ? core : core;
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

function renderInline(nodes: JsonNode[] | undefined, headingContent = false) {
  const segments: InlineSegment[] = [];
  collectInlineSegments(nodes, segments);
  if (!segments.length) return "";
  let offset = 0;
  const normalized = segments.map((segment, segmentIndex) => {
    const atEdge =
      offset === 0 ||
      (segmentIndex > 0 && segments[segmentIndex - 1]?.text === "\n");
    const nextText = {
      ...segment,
      text: segment.marks?.length
        ? segment.text
        : preserveSignificantSpaces(segment.text, atEdge),
    };
    offset += segment.text.length;
    return nextText;
  });
  return serializeInline(normalized, headingContent);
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
  const lines: string[] = [];
  let firstParagraph = true;

  for (const child of node.content ?? []) {
    if (child.type === "paragraph") {
      const text = renderInline(child.content);
      if (firstParagraph) {
        lines.push(`${marker}${text}`);
        firstParagraph = false;
      } else {
        lines.push("");
        lines.push(indentEveryLine(text, contentIndent));
      }
    } else if (
      child.type === "bulletList" ||
      child.type === "orderedList" ||
      child.type === "taskList"
    ) {
      const nestedMd = renderNode(child);
      if (nestedMd) lines.push(indentEveryLine(nestedMd, nestedIndent));
    } else {
      const block = renderNode(child);
      if (block) lines.push(indentEveryLine(block, contentIndent));
    }
  }

  if (!lines.length) lines.push(marker);
  return lines.join("\n");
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

function renderBulletList(node: JsonNode, useStarMarker: boolean) {
  return renderListItems(node.content ?? [], () => (useStarMarker ? "* " : "- "));
}

function renderOrderedList(node: JsonNode, useParenMarker: boolean) {
  let n = Number(node.attrs?.start ?? 1);
  return renderListItems(node.content ?? [], () => {
    const marker = useParenMarker ? `${n}) ` : `${n}. `;
    n += 1;
    return marker;
  });
}

function renderNode(node: JsonNode): string {
  const type = node.type ?? "";
  if (type === "paragraph") return renderInline(node.content);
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
  if (type === "bulletList") return renderBulletList(node, false);
  if (type === "orderedList") return renderOrderedList(node, false);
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
  const blocks: string[] = [];
  let lastType: string | null = null;
  let bulletAlternate = false;
  let orderedAlternate = false;

  for (const node of root.content ?? []) {
  const type = node.type ?? "";
    if (type === "bulletList") {
      if (lastType === "bulletList") bulletAlternate = !bulletAlternate;
      else bulletAlternate = false;
      blocks.push(renderBulletList(node, bulletAlternate));
    } else if (type === "orderedList") {
      if (lastType === "orderedList") orderedAlternate = !orderedAlternate;
      else orderedAlternate = false;
      blocks.push(renderOrderedList(node, orderedAlternate));
    } else {
      const block = renderNode(node);
      if (block.length > 0) blocks.push(block);
    }
    if (type) lastType = type;
    else lastType = null;
  }

  if (!blocks.length) return "\n";
  return `${blocks.join("\n\n")}\n`;
}