const INVALID = /[<>:"/\\|?*\u0000-\u001f]/g;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
const MAX_NAME = 180;
const FALLBACK = "Sin título";

export function sanitizeFileStem(title: string | null | undefined) {
  let stem = (title ?? "").trim().replace(INVALID, " ").replace(/\s+/g, " ").trim();
  stem = stem.replace(/[.\s]+$/g, "");
  if (!stem) stem = FALLBACK;
  if (RESERVED.test(stem)) stem = `${stem}_`;
  if (stem.length > MAX_NAME) {
    stem = stem.slice(0, MAX_NAME).replace(/[.\s]+$/g, "") || FALLBACK;
  }
  return stem;
}

/** Asigna nombres de archivo únicos dentro de un mismo directorio. */
export function disambiguateFileStems(titles: string[]) {
  const used = new Set<string>();
  return titles.map((title) => {
    let stem = sanitizeFileStem(title);
    if (!used.has(stem)) {
      used.add(stem);
      return stem;
    }
    let n = 2;
    while (used.has(`${stem} (${n})`)) n += 1;
    const next = `${stem} (${n})`;
    used.add(next);
    return next;
  });
}

export function zipEntryPath(parts: string[]) {
  return parts
    .map((part) => sanitizeFileStem(part))
    .filter(Boolean)
    .join("/");
}