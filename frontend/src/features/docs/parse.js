// Separa el Markdown de una página en título (# …), entradilla (primer párrafo) y resto.
export function splitDoc(body) {
  let rest = body.replace(/\r\n/g, "\n").trim();
  const heading = rest.match(/^#\s+(.+)\n*/);
  const title = heading ? heading[1].trim() : "";
  if (heading) rest = rest.slice(heading[0].length);
  // La entradilla es el primer bloque si es un párrafo normal (no título, lista, cita ni código).
  const lead = rest.match(/^(?![#>*`-]|\d+\.)([^\n]+(?:\n[^\n]+)*)\n*/);
  if (lead) rest = rest.slice(lead[0].length);
  return { title, lead: lead ? lead[1] : null, rest };
}

export function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Apartados (## y ###) para "En esta página". El id coincide con el que ponen los componentes h2 y h3.
export function docHeadings(markdown) {
  return [...markdown.matchAll(/^(#{2,3})\s+(.+)$/gm)].map((match) => {
    const text = match[2].replace(/`/g, "").trim();
    return { id: slugify(text), text, level: match[1].length };
  });
}
