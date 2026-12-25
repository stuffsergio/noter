import { describe, expect, it } from "vitest";
import { disambiguateFileStems, sanitizeFileStem } from "../src/markdown/filename.js";
import { tiptapToMarkdown } from "../src/markdown/tiptap-to-markdown.js";

const FULL_DOC = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Notas" }],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Detalle" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Texto " },
        {
          type: "text",
          text: "con marcas",
          marks: [
            { type: "bold" },
            { type: "italic" },
            { type: "underline" },
            { type: "strike" },
            { type: "code" },
            {
              type: "link",
              attrs: {
                href: "https://noter.dev",
                target: "_blank",
                rel: "noopener noreferrer nofollow",
                class: null,
              },
            },
          ],
        },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Viñeta" }] }],
        },
      ],
    },
    {
      type: "orderedList",
      attrs: { start: 1 },
      content: [
        {
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Número" }] }],
        },
      ],
    },
    {
      type: "taskList",
      content: [
        {
          type: "taskItem",
          attrs: { checked: false },
          content: [{ type: "paragraph", content: [{ type: "text", text: "Pendiente" }] }],
        },
        {
          type: "taskItem",
          attrs: { checked: true },
          content: [{ type: "paragraph", content: [{ type: "text", text: "Hecho" }] }],
        },
      ],
    },
    {
      type: "codeBlock",
      attrs: { language: "javascript" },
      content: [{ type: "text", text: "const n = 1;" }],
    },
    {
      type: "blockquote",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Una cita" }] }],
    },
    { type: "horizontalRule" },
  ],
};

describe("tiptap a markdown", () => {
  it("convierte todos los tipos de bloque del editor", () => {
    const markdown = tiptapToMarkdown(FULL_DOC);
    expect(markdown).toContain("# Notas");
    expect(markdown).toContain("## Detalle");
    expect(markdown).toContain("**");
    expect(markdown).toContain("<u>con marcas</u>");
    expect(markdown).toContain("~~");
    expect(markdown).toContain("`con marcas`");
    expect(markdown).toContain("[con marcas](https://noter.dev)");
    expect(markdown).toContain("- Viñeta");
    expect(markdown).toContain("1. Número");
    expect(markdown).toContain("- [ ] Pendiente");
    expect(markdown).toContain("- [x] Hecho");
    expect(markdown).toContain("```javascript");
    expect(markdown).toContain("const n = 1;");
    expect(markdown).toContain("> Una cita");
    expect(markdown).toContain("---");
  });
});

describe("nombres de archivo", () => {
  it("limpia caracteres inválidos y usa título por defecto", () => {
    expect(sanitizeFileStem("  ")).toBe("Sin título");
    expect(sanitizeFileStem('Nota: prueba <test>')).toBe("Nota prueba test");
    expect(sanitizeFileStem("Año · documentación")).toBe("Año · documentación");
  });

  it("desambigua títulos repetidos en la misma carpeta", () => {
    expect(disambiguateFileStems(["Ideas", "Ideas", "Otra"])).toEqual([
      "Ideas",
      "Ideas (2)",
      "Otra",
    ]);
  });
});