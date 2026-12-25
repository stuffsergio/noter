import introduccion from "./introduccion.md?raw";
import comandosBasicos from "./comandos-basicos.md?raw";
import usoBasico from "./uso-basico.md?raw";
import compartir from "./compartir.md?raw";
import comandosExtendidos from "./comandos-extendidos.md?raw";
import menuContextual from "./menu-contextual.md?raw";
import exportar from "./exportar.md?raw";

// Grupos del índice, en orden. Cada página dice a qué grupo pertenece.
export const docsGroups = [
  { id: "empezar", title: "Empezar" },
  { id: "editor", title: "El editor" },
  { id: "colaborar", title: "Colaborar" },
];

// El orden de este array es el del índice y el de los botones Anterior / Siguiente.
export const docsPages = [
  { slug: "introduccion", title: "Introducción", group: "empezar", body: introduccion },
  { slug: "comandos-basicos", title: "Comandos básicos", group: "empezar", body: comandosBasicos },
  { slug: "uso-basico", title: "Uso básico", group: "empezar", body: usoBasico },
  { slug: "comandos-extendidos", title: "Comandos extendidos", group: "editor", body: comandosExtendidos },
  { slug: "menu-contextual", title: "Menú contextual", group: "editor", body: menuContextual },
  { slug: "exportar", title: "Exportar notas", group: "editor", body: exportar },
  { slug: "compartir", title: "Compartir", group: "colaborar", body: compartir },
];

// Páginas que aún no existen: salen en el índice, sin enlace y con la marca `docsCopy.soon`.
export const docsUpcoming = [{ title: "MCP", group: "colaborar" }];

export const docsCopy = {
  index: "Índice",
  onThisPage: "En esta página",
  previous: "Anterior",
  next: "Siguiente",
  soon: "Pronto",
};

export function findDoc(slug) {
  return docsPages.find((page) => page.slug === slug) ?? null;
}
