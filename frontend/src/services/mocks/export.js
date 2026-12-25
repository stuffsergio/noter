import { findAccess } from "./documents.js";
import { delay, readDb, requireUser } from "./db.js";

function safeStem(title) {
  let stem = (title ?? "").trim() || "Sin título";
  return stem.replace(/[<>:"/\\|?*]+/g, " ");
}

function markdownFromContent(content) {
  if (!content?.content?.length) return "";
  const parts = [];
  for (const block of content.content) {
    if (block.type === "heading") {
      const level = block.attrs?.level ?? 1;
      const text = block.content?.[0]?.text ?? "";
      parts.push(`${"#".repeat(level)} ${text}`);
    } else if (block.type === "paragraph") {
      parts.push(block.content?.map((node) => node.text ?? "").join("") ?? "");
    }
  }
  return `${parts.join("\n\n")}\n`;
}

export async function exportDocumentMarkdown(documentId, content) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const access = findAccess(db, user, documentId);
  if (!access) {
    throw Object.assign(new Error("No se ha encontrado el documento."), { status: 404 });
  }
  const source = content ?? access.document.content;
  const blob = new Blob([markdownFromContent(source)], { type: "text/markdown;charset=utf-8" });
  return { blob, filename: `${safeStem(access.document.title)}.md` };
}

export async function flushExportDocument(_documentId) {
  await delay();
  return { ok: true };
}

export async function exportAllMarkdownZip() {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  const owned = db.documents.filter((item) => item.userId === user.id);
  if (!owned.length) {
    throw Object.assign(new Error("No hay notas para exportar."), { status: 404 });
  }
  const combined = owned
    .map((document) => `# ${document.title}\n\n${markdownFromContent(document.content)}`)
    .join("\n---\n\n");
  const blob = new Blob([combined], { type: "application/zip" });
  return { blob, filename: "noter-export-mock.zip" };
}