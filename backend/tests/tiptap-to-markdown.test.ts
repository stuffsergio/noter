import MarkdownIt from "markdown-it";
import { describe, expect, it } from "vitest";
import { attachmentContentDisposition } from "../src/markdown/content-disposition.js";
import { resolveTipTapJson } from "../src/markdown/document-content.js";
import {
  disambiguateFileStems,
  disambiguateFolderNames,
  ensureUniqueZipPaths,
  sanitizeFileStem,
} from "../src/markdown/filename.js";
import { tiptapToMarkdown } from "../src/markdown/tiptap-to-markdown.js";

const md = new MarkdownIt("commonmark", { html: true }).enable(["table"]);

function doc(...content: unknown[]) {
  return { type: "doc", content };
}

describe("tiptap a markdown — casos corregidos", () => {
  it("anida viñetas bajo lista numerada con la sangría del marcador", () => {
    const json = doc({
      type: "orderedList",
      content: [
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "uno" }] },
            {
              type: "bulletList",
              content: [
                {
                  type: "listItem",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "hijo" }] }],
                },
              ],
            },
          ],
        },
      ],
    });
    const markdown = tiptapToMarkdown(json);
    expect(markdown).toBe("1. uno\n   - hijo\n");
    const tokens = md.parse(markdown, {});
    const ordered = tokens.find((token) => token.type === "ordered_list_open");
    const bullet = tokens.find((token) => token.type === "bullet_list_open");
    expect(ordered).toBeTruthy();
    expect(bullet).toBeTruthy();
    expect(bullet!.level).toBeGreaterThan(ordered!.level);
  });

  it("sangra bloques de código de varias líneas dentro de un ítem de lista", () => {
    const json = doc({
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "item" }] },
            {
              type: "codeBlock",
              attrs: { language: "txt" },
              content: [{ type: "text", text: "linea1\nlinea2" }],
            },
          ],
        },
      ],
    });
    const markdown = tiptapToMarkdown(json);
    expect(markdown).toContain("  ```txt\n  linea1\n  linea2\n  ```\n");
  });

  it("conserva líneas en blanco y triples comillas en bloques de código", () => {
    const body = "a\n\n\nb\n```json";
    const json = doc({
      type: "codeBlock",
      attrs: { language: null },
      content: [{ type: "text", text: body }],
    });
    const markdown = tiptapToMarkdown(json);
    expect(markdown).toContain("a\n\n\nb");
    expect(markdown).toMatch(/^````/m);
    expect(markdown).toContain("```json");
  });

  it("separa párrafos en citas con líneas en blanco citadas", () => {
    const json = doc({
      type: "blockquote",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "uno" }] },
        { type: "paragraph", content: [{ type: "text", text: "dos" }] },
      ],
    });
    const markdown = tiptapToMarkdown(json);
    expect(markdown).toBe("> uno\n>\n> dos\n");
  });

  it("no escapa barras invertidas en código en línea", () => {
    const json = doc({
      type: "paragraph",
      content: [{ type: "text", text: "C:\\tmp", marks: [{ type: "code" }] }],
    });
    expect(tiptapToMarkdown(json)).toBe("`C:\\tmp`\n");
  });

  it("escapa texto que parece markdown sin barras innecesarias", () => {
    const json = doc({
      type: "paragraph",
      content: [{ type: "text", text: "# no es título" }],
    });
    expect(tiptapToMarkdown(json)).toBe("\\# no es título\n");
    const boldish = doc({
      type: "paragraph",
      content: [{ type: "text", text: "<b>no html</b>" }],
    });
    expect(tiptapToMarkdown(boldish)).toBe("&lt;b&gt;no html&lt;/b&gt;\n");
  });

  it("saca espacios finales fuera de las marcas de énfasis", () => {
    const json = doc({
      type: "paragraph",
      content: [
        { type: "text", text: "hola ", marks: [{ type: "bold" }] },
        { type: "text", text: "mundo" },
      ],
    });
    expect(tiptapToMarkdown(json)).toBe("**hola** mundo\n");
  });

  it("lista numerada de dos cifras mantiene la anidación", () => {
    const items = [];
    for (let i = 1; i <= 10; i += 1) {
      if (i === 10) {
        items.push({
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "diez" }] },
            {
              type: "bulletList",
              content: [
                {
                  type: "listItem",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "anidado" }] }],
                },
              ],
            },
          ],
        });
      } else {
        items.push({
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: String(i) }] }],
        });
      }
    }
    const markdown = tiptapToMarkdown(doc({ type: "orderedList", content: items }));
    expect(markdown).toContain("10. diez\n    - anidado\n");
  });
});

describe("cabeceras y nombres de archivo", () => {
  it("genera Content-Disposition con filename* UTF-8", () => {
    const header = attachmentContentDisposition("Ideas 🚀.md");
    expect(header).toContain("filename*=UTF-8''");
    expect(header).toContain("Ideas");
    expect(header).not.toMatch(/[\u{1F680}]/u);
  });

  it("desambigua mayúsculas y carpetas reservadas", () => {
    expect(disambiguateFileStems(["Nota", "nota"])).toEqual(["Nota", "Nota (2)"]);
    expect(disambiguateFolderNames(["Compartidos conmigo", "Otra"])).toEqual([
      "Compartidos conmigo (carpeta)",
      "Otra",
    ]);
    const paths = ensureUniqueZipPaths([
      { path: "Trabajo/a.md", content: "1" },
      { path: "trabajo/A.md", content: "2" },
    ]);
    expect(paths[0]!.path).not.toBe(paths[1]!.path);
  });

  it("limpia caracteres inválidos conservando acentos", () => {
    expect(sanitizeFileStem("Precio €")).toBe("Precio €");
    expect(sanitizeFileStem("Plan – enero")).toBe("Plan – enero");
  });
});

describe("resolución de contenido Yjs", () => {
  it("usa JSON guardado si el estado Yjs está vacío de contenido", () => {
    const emptyYjs = Buffer.from([0, 0]);
    const json = resolveTipTapJson(
      {
        yjsState: emptyYjs.length > 2 ? emptyYjs : null,
        content: {
          type: "doc",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "desde json" }] },
          ],
        },
      },
      undefined,
    );
    expect(json).toMatchObject({
      content: [{ content: [{ text: "desde json" }] }],
    });
  });
});