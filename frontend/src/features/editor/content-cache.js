export const EMPTY_DOCUMENT = { type: "doc", content: [{ type: "paragraph" }] };

const cache = new Map();

export function rememberContent(id, content) {
  if (content?.type === "doc") cache.set(id, content);
}

export function readContent(id) {
  return cache.get(id) ?? null;
}

export function asDocumentContent(content) {
  if (content?.type === "doc") return content;
  return EMPTY_DOCUMENT;
}
