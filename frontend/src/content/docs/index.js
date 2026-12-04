import introduccion from "./introduccion.md?raw";
import comandosBasicos from "./comandos-basicos.md?raw";

export const docsPages = [
  { slug: "introduccion", title: "Introducción", body: introduccion },
  { slug: "comandos-basicos", title: "Comandos básicos", body: comandosBasicos },
];

export const docsUpcoming = [{ title: "MCP (próximamente)" }];

export function findDoc(slug) {
  return docsPages.find((page) => page.slug === slug) ?? null;
}
