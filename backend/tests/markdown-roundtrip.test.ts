import MarkdownIt from "markdown-it";
import type { Token } from "markdown-it";
import { describe, expect, it } from "vitest";
import { tiptapToMarkdown } from "../src/markdown/tiptap-to-markdown.js";

const md = new MarkdownIt("commonmark", { html: true }).enable(["table"]);

function doc(...content: unknown[]) {
  return { type: "doc", content };
}

function paragraph(text: string) {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

function visibleTextFromHtml(html: string) {
  return html
    .replace(/^<p>/, "")
    .replace(/<\/p>\s*$/, "")
    .replace(/<br\s*\/?>\s*/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&#160;/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/&#8203;/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');
}

function roundTripVisible(json: unknown) {
  const markdown = tiptapToMarkdown(json);
  const rendered = md.render(markdown);
  return { markdown, visible: visibleTextFromHtml(rendered) };
}

function inlinePlainText(markdownLine: string) {
  const [inline] = md.parseInline(markdownLine, {});
  const parts: string[] = [];
  const walk = (items: Token[]) => {
    for (const token of items) {
      if (token.type === "text") parts.push(token.content);
      if (token.children) walk(token.children);
    }
  };
  walk(inline?.children ?? []);
  return parts.join("");
}

function expectRoundTrip(json: unknown, expectedVisible: string) {
  const { markdown, visible } = roundTripVisible(json);
  expect(visible).toBe(expectedVisible);
  return markdown;
}

describe("markdown ida y vuelta (TipTap → MD → markdown-it)", () => {
  it("no duplica barras en texto literal", () => {
    const markdown = expectRoundTrip(
      doc(paragraph("mi_archivo_final.txt 2*3*4")),
      "mi_archivo_final.txt 2*3*4",
    );
    expect(markdown).toBe("mi_archivo_final.txt 2\\*3\\*4\n");
    expect(markdown).not.toMatch(/\\\\/);
  });

  it("escapa listas ordenadas falsas sin barra delante del dígito", () => {
    expect(expectRoundTrip(doc(paragraph("1. Comprar")), "1. Comprar")).toBe("1\\. Comprar\n");
  });

  it("escapa asterisco inicial sin doble barra", () => {
    const markdown = expectRoundTrip(doc(paragraph("* no lista")), "* no lista");
    expect(markdown).toBe("\\* no lista\n");
    expect(markdown).not.toMatch(/\\\\/);
  });

  it("conserva citas, reglas, fences y enlaces literales", () => {
    expectRoundTrip(doc(paragraph("> no es cita")), "> no es cita");
    expectRoundTrip(doc(paragraph("---")), "---");
    expectRoundTrip(doc(paragraph("```json")), "```json");
    expectRoundTrip(doc(paragraph("[l](u)")), "[l](u)");
    expectRoundTrip(doc(paragraph("~~z~~")), "~~z~~");
    expectRoundTrip(doc(paragraph("&copy;")), "&copy;");
    expectRoundTrip(doc(paragraph("C:\\*tmp")), "C:\\*tmp");
    expectRoundTrip(doc(paragraph("+ x")), "+ x");
    expectRoundTrip(doc(paragraph("1) x")), "1) x");
  });

  it("escapa texto tras salto de línea duro en el párrafo", () => {
    const json = doc({
      type: "paragraph",
      content: [
        { type: "text", text: "arriba" },
        { type: "hardBreak" },
        { type: "text", text: "> abajo" },
      ],
    });
    const { markdown, visible } = roundTripVisible(json);
    expect(visible).toBe("arriba\n> abajo");
    expect(markdown).toContain("\\> abajo");
  });

  it("mantiene enlaces con corchete en el texto y url con espacios o paréntesis", () => {
    const json = doc({
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "ver [a]b",
          marks: [{ type: "link", attrs: { href: "https://x.test/a b" } }],
        },
      ],
    });
    const { markdown } = roundTripVisible(json);
    expect(inlinePlainText(markdown.trim())).toBe("ver [a]b");
    expect(markdown).toContain("<https://x.test/a b>");
    const withParen = doc({
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "doc",
          marks: [{ type: "link", attrs: { href: "https://x.test/a(b)" } }],
        },
      ],
    });
    const rendered = roundTripVisible(withParen);
    expect(rendered.visible).toBe("doc");
    expect(rendered.markdown).toContain("<https://x.test/a(b)>");
  });

  it("separa dos párrafos dentro de un ítem de lista", () => {
    const json = doc({
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [paragraph("uno"), paragraph("dos")],
        },
      ],
    });
    const markdown = tiptapToMarkdown(json);
    expect(markdown).toBe("- uno\n\n  dos\n");
    const items = md.parse(markdown, {}).filter((t) => t.type === "paragraph_open");
    expect(items.length).toBeGreaterThanOrEqual(2);
  });

  it("anida tareas con marcador [ ]", () => {
    const json = doc({
      type: "taskList",
      content: [
        {
          type: "taskItem",
          attrs: { checked: false },
          content: [
            paragraph("padre"),
            {
              type: "taskList",
              content: [
                {
                  type: "taskItem",
                  attrs: { checked: true },
                  content: [paragraph("hija")],
                },
              ],
            },
          ],
        },
      ],
    });
    const markdown = tiptapToMarkdown(json);
    expect(markdown).toMatch(/- \[ \] padre\n {2}- \[x\] hija/);
    const tokens = md.parse(markdown, {});
    const taskMarkers = tokens.filter((t) => t.content?.includes("[ ]") || t.content?.includes("[x]"));
    expect(taskMarkers.length).toBeGreaterThan(0);
  });

  it("no interpreta literales de énfasis ni títulos vacíos", () => {
    for (const text of ["__init__", "_priv_", '"q"__init__', "é_á", "*", "##", "1.", "---", "===", "## a #"]) {
      expectRoundTrip(doc(paragraph(text)), text);
    }
  });

  it("separación de listas del mismo tipo con marcadores alternos", () => {
    const json = doc(
      {
        type: "bulletList",
        content: [{ type: "listItem", content: [paragraph("a")] }],
      },
      {
        type: "bulletList",
        content: [{ type: "listItem", content: [paragraph("b")] }],
      },
    );
    const markdown = tiptapToMarkdown(json);
    expect(markdown).toBe("- a\n\n* b\n");
    const lists = md.parse(markdown, {}).filter((token) => token.type === "bullet_list_open");
    expect(lists.length).toBe(2);
  });

  it("conserva el orden párrafo, sublista y párrafo en un ítem", () => {
    const json = doc({
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            paragraph("uno"),
            {
              type: "bulletList",
              content: [
                {
                  type: "listItem",
                  content: [paragraph("hijo")],
                },
              ],
            },
            paragraph("dos"),
          ],
        },
      ],
    });
    const markdown = tiptapToMarkdown(json);
    expect(markdown.indexOf("uno")).toBeLessThan(markdown.indexOf("hijo"));
    expect(markdown.indexOf("hijo")).toBeLessThan(markdown.indexOf("dos"));
  });

  it("fuzz con semilla fija: 20000 párrafos literales sin formato", () => {
    const CHUNKS = [
      "mi_archivo.txt",
      "__init__",
      "_priv_",
      "*",
      "**",
      "`",
      "~~",
      "[x](y)",
      "![a](b)",
      "<b>",
      "&amp;",
      "C:\\tmp",
      "\\",
      "#",
      "-",
      "+",
      "1.",
      "1)",
      ">",
      "---",
      "===",
      "|",
      "é_á",
      " ",
    ];
    let seed = 0xdecaf;
    const rng = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let index = 0; index < 20_000; index += 1) {
      const parts: string[] = [];
      const count = 1 + Math.floor(rng() * 5);
      for (let chunk = 0; chunk < count; chunk += 1) {
        parts.push(CHUNKS[Math.floor(rng() * CHUNKS.length)]!);
        if (rng() < 0.3) parts.push(" ");
      }
      const text = parts.join("");
      const json = doc(paragraph(text));
      const markdown = tiptapToMarkdown(json);
      const html = md.render(markdown);
      expect(html.match(/<p>/g)?.length ?? 0).toBe(1);
      expect(visibleTextFromHtml(html)).toBe(text);
    }
  });

  it("fuzz con saltos de línea y marcas mezcladas", () => {
    const rngText = "a*__ `~[] é_á";
    const json = doc({
      type: "paragraph",
      content: [
        { type: "text", text: "x" },
        { type: "hardBreak" },
        { type: "text", text: rngText, marks: [{ type: "bold" }] },
        { type: "text", text: "_" },
        { type: "text", text: "fin", marks: [{ type: "italic" }] },
      ],
    });
    const { markdown, visible } = roundTripVisible(json);
    expect(visible.replace(/\n+/g, "\n")).toBe(`x\n${rngText}_fin`);
    expect(markdown).toContain("x  \n");
  });

  it("negrita pegada a palabra siguiente permanece legible", () => {
    const json = doc({
      type: "paragraph",
      content: [
        { type: "text", text: "hola:", marks: [{ type: "bold" }] },
        { type: "text", text: "mundo" },
      ],
    });
    const { markdown, visible } = roundTripVisible(json);
    expect(visible).toBe("hola:mundo");
    expect(markdown).toContain("<strong>hola:</strong>");
  });
});