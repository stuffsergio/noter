import { updateDocument } from "@/services";
import { rememberContent } from "./content-cache";
import { useEditorStore } from "./store";

const RETRY_DELAYS = [2000, 4000, 8000];

const editors = new Map();
const versions = new Map();
const timers = new Map();
const chains = new Map();
const live = new Set();
const liveRetries = new Map();

export function setLiveDocument(id, enabled) {
  if (enabled) live.add(id);
  else live.delete(id);
}

export function setLiveRetry(id, retry) {
  if (retry) liveRetries.set(id, retry);
  else liveRetries.delete(id);
}

function documentAlive(id) {
  return useEditorStore.getState().tree.documents.some((document) => document.id === id);
}

function canPersist(id) {
  const document = useEditorStore.getState().tree.documents.find((item) => item.id === id);
  return document?.role !== "viewer";
}

function setStatus(id, status) {
  if (!documentAlive(id)) return;
  useEditorStore.getState().setSaveStatus(id, status);
}

function touch(id) {
  const next = (versions.get(id) ?? 0) + 1;
  versions.set(id, next);
  return next;
}

function clearTimer(id) {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
}

export function bindEditor(id, handle) {
  editors.set(id, handle);
  return () => {
    if (editors.get(id) === handle) editors.delete(id);
  };
}

export function discardSave(id) {
  clearTimer(id);
  touch(id);
  editors.delete(id);
}

function enqueue(id, job) {
  const prev = chains.get(id) ?? Promise.resolve();
  const next = prev.then(job, job);
  chains.set(id, next);
  return next;
}

async function execute(id, version, attempt) {
  if (versions.get(id) !== version) return false;
  const handle = editors.get(id);
  if (!handle || !documentAlive(id) || !canPersist(id)) return false;
  const content = handle.getJSON();
  setStatus(id, "saving");
  try {
    await updateDocument(id, { content });
    if (versions.get(id) !== version) return false;
    rememberContent(id, content);
    setStatus(id, "saved");
    return true;
  } catch {
    if (versions.get(id) !== version || !documentAlive(id)) return false;
    if (attempt < RETRY_DELAYS.length) {
      clearTimer(id);
      const timer = setTimeout(() => {
        timers.delete(id);
        enqueue(id, () => execute(id, version, attempt + 1));
      }, RETRY_DELAYS[attempt]);
      timers.set(id, timer);
      return false;
    }
    setStatus(id, "error");
    return false;
  }
}

export function markDirty(id) {
  if (!id || id.startsWith("tmp:") || live.has(id) || !canPersist(id)) return;
  const version = touch(id);
  clearTimer(id);
  setStatus(id, "dirty");
  const timer = setTimeout(() => {
    timers.delete(id);
    enqueue(id, () => execute(id, version, 0));
  }, 1000);
  timers.set(id, timer);
}

export function isLiveDocument(id) {
  return live.has(id);
}

export async function waitForSaveSettled(id, timeoutMs = 20_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const status = useEditorStore.getState().saveStatus[id] ?? "saved";
    if (status === "saved") return true;
    if (status === "error") return false;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const final = useEditorStore.getState().saveStatus[id];
  return final === "saved";
}

export function saveNow(id) {
  if (!id || id.startsWith("tmp:")) return Promise.resolve(false);
  if (!canPersist(id)) return Promise.resolve(true);
  if (live.has(id)) {
    liveRetries.get(id)?.();
    return Promise.resolve(true);
  }
  const version = touch(id);
  clearTimer(id);
  return enqueue(id, () => execute(id, version, 0));
}

export async function closeTab(id) {
  const status = useEditorStore.getState().saveStatus[id];
  if (status === "dirty" || status === "saving" || status === "error") {
    const ok = await saveNow(id);
    if (!ok && useEditorStore.getState().saveStatus[id] !== "saved") {
      useEditorStore.getState().reportError("No se ha podido guardar. El documento sigue abierto.");
      return false;
    }
  }
  discardSave(id);
  useEditorStore.getState().removeTab(id);
  return true;
}
