const INVALID = /[<>:"/\\|?*\u0000-\u001f]/g;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
const MAX_NAME = 180;
const FALLBACK = "Sin título";

export const SHARED_EXPORT_FOLDER = "Compartidos conmigo";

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

function claimStem(stem: string, used: Map<string, string>) {
  const key = stem.toLowerCase();
  if (!used.has(key)) {
    used.set(key, stem);
    return stem;
  }
  const base = used.get(key)!;
  let n = 2;
  let candidate = `${base} (${n})`;
  while (used.has(candidate.toLowerCase())) {
    n += 1;
    candidate = `${base} (${n})`;
  }
  used.set(candidate.toLowerCase(), candidate);
  return candidate;
}

/** Nombres únicos en la misma carpeta (Windows no distingue mayúsculas). */
export function disambiguateFileStems(titles: string[]) {
  const used = new Map<string, string>();
  return titles.map((title) => claimStem(sanitizeFileStem(title), used));
}

/** Nombres de carpeta únicos entre hermanas (misma regla que archivos). */
export function disambiguateFolderNames(names: string[]) {
  const used = new Map<string, string>();
  return names.map((name) => {
    let stem = sanitizeFileStem(name);
    if (stem.toLowerCase() === SHARED_EXPORT_FOLDER.toLowerCase()) {
      stem = `${SHARED_EXPORT_FOLDER} (carpeta)`;
    }
    return claimStem(stem, used);
  });
}

export function zipEntryPath(parts: string[]) {
  return parts
    .map((part) => sanitizeFileStem(part))
    .filter(Boolean)
    .join("/");
}

export type ZipPathEntry = { path: string; content: string };

/** Garantiza rutas de zip únicas (comparación sin distinguir mayúsculas). */
export function ensureUniqueZipPaths(entries: ZipPathEntry[]) {
  const used = new Set<string>();
  return entries.map((entry) => {
    if (!used.has(entry.path.toLowerCase())) {
      used.add(entry.path.toLowerCase());
      return entry;
    }
    const slash = entry.path.lastIndexOf("/");
    const dir = slash >= 0 ? entry.path.slice(0, slash + 1) : "";
    const file = slash >= 0 ? entry.path.slice(slash + 1) : entry.path;
    const ext = file.endsWith(".md") ? ".md" : "";
    const base = ext ? file.slice(0, -3) : file;
    let n = 2;
    let path = entry.path;
    while (used.has(path.toLowerCase())) {
      path = `${dir}${base} (${n})${ext}`;
      n += 1;
    }
    used.add(path.toLowerCase());
    return { ...entry, path };
  });
}