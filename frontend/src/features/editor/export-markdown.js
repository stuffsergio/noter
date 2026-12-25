import { exportAllMarkdownZip, exportDocumentMarkdown, flushExportDocument } from "@/services";
import { isLiveDocument, saveNow, waitForSaveSettled } from "./autosave";
import { getBridge } from "./editor-bridge";
import { getLiveProvider } from "./live";
import { useEditorStore } from "./store";

function safeStem(title) {
  const invalid = /[<>:"/\\|?*]/g;
  let stem = (title ?? "").trim().replace(invalid, " ").replace(/\s+/g, " ").trim();
  stem = stem.replace(/[.\s]+$/g, "");
  return stem || "Sin título";
}

function waitForProviderSynced(provider, timeoutMs = 8_000) {
  if (!provider) return Promise.resolve(true);
  if (provider.isSynced) return Promise.resolve(true);
  const started = Date.now();
  return new Promise((resolve) => {
    const step = () => {
      if (provider.isSynced) {
        resolve(true);
        return;
      }
      if (Date.now() - started >= timeoutMs) {
        resolve(false);
        return;
      }
      setTimeout(step, 50);
    };
    step();
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

async function persistEditableTab(tabId, document) {
  if (isLiveDocument(tabId)) {
    const provider = getLiveProvider(tabId);
    provider?.flushPendingUpdates?.();
    provider?.forceSync?.();
    const synced = await waitForProviderSynced(provider);
    if (!synced) return false;
    try {
      await flushExportDocument(tabId);
    } catch {
      return false;
    }
    await sleep(1600);
    return true;
  }
  const persisted = await saveNow(tabId);
  const settled = await waitForSaveSettled(tabId);
  return Boolean(persisted && settled);
}

async function prepareEditableOpenTabs() {
  const { openTabs, tree, reportError } = useEditorStore.getState();
  const failures = [];

  for (const tabId of openTabs) {
    if (typeof tabId !== "string" || tabId.startsWith("tmp:")) continue;
    const document = tree.documents.find((item) => item.id === tabId);
    if (!document || document.role === "viewer") continue;
    if (!(await persistEditableTab(tabId, document))) failures.push(document.title ?? tabId);
  }

  if (failures.length) {
    reportError(
      `No se pudo guardar antes de exportar: ${failures.join(", ")}. El ZIP no se ha descargado.`,
    );
    return false;
  }
  return true;
}

export async function downloadDocumentMarkdown(documentId, title) {
  const bridge = getBridge(documentId);
  let content;
  if (bridge?.editor) {
    const document = useEditorStore.getState().tree.documents.find((item) => item.id === documentId);
    if (document && document.role !== "viewer") {
      if (!(await persistEditableTab(documentId, document))) {
        useEditorStore
          .getState()
          .reportError("No se pudo guardar la nota antes de exportar.");
        return;
      }
    }
    content = bridge.editor.getJSON();
  }
  const { blob, filename } = await exportDocumentMarkdown(documentId, content);
  downloadBlob(blob, filename ?? `${safeStem(title)}.md`);
}

export async function downloadAllMarkdownZip() {
  if (!(await prepareEditableOpenTabs())) return;
  const { blob, filename } = await exportAllMarkdownZip();
  downloadBlob(
    blob,
    filename ?? `noter-export-${new Date().toISOString().slice(0, 10)}.zip`,
  );
}