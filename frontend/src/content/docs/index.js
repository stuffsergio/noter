import introduccion from "./introduccion.md?raw";
import comandosBasicos from "./comandos-basicos.md?raw";
import usoBasico from "./uso-basico.md?raw";
import compartir from "./compartir.md?raw";
import comandosExtendidos from "./comandos-extendidos.md?raw";
import menuContextual from "./menu-contextual.md?raw";

export const docsPages = [
  { slug: "introduccion", title: "Introducción", body: introduccion },
  { slug: "comandos-basicos", title: "Comandos básicos", body: comandosBasicos },
  { slug: "uso-basico", title: "Uso básico", body: usoBasico },
  { slug: "compartir", title: "Compartir", body: compartir },
  { slug: "comandos-extendidos", title: "Comandos extendidos", body: comandosExtendidos },
  { slug: "menu-contextual", title: "Menú contextual", body: menuContextual },
];

export const docsUpcoming = [{ title: "MCP (próximamente)" }];

export function findDoc(slug) {
  return docsPages.find((page) => page.slug === slug) ?? null;
}
