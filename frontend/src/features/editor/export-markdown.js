import { exportAllMarkdownZip, exportDocumentMarkdown } from "@/services";
import { saveNow } from "./autosave";
import { getBridge } from "./editor-bridge";

function safeStem(title) {
  const invalid = /[<>:"/\\|?*]/g;
  let stem = (title ?? "").trim().replace(invalid, " ").replace(/\s+/g, " ").trim();
  stem = stem.replace(/[.\s]+$/g, "");
  return stem || "Sin título";
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadDocumentMarkdown(documentId, title) {
  const bridge = getBridge(documentId);
  let content;
  if (bridge?.editor) {
    await saveNow(documentId);
    content = bridge.editor.getJSON();
  }
  const { blob, filename } = await exportDocumentMarkdown(documentId, content);
  downloadBlob(blob, filename ?? `${safeStem(title)}.md`);
}

export async function downloadAllMarkdownZip() {
  const { blob, filename } = await exportAllMarkdownZip();
  downloadBlob(
    blob,
    filename ?? `noter-export-${new Date().toISOString().slice(0, 10)}.zip`,
  );
}