const PREFIX = "noter-editor";

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item) => typeof item === "string" && item && !item.startsWith("tmp:"));
  } catch {
    return [];
  }
}

export function loadEditorState(userId) {
  const sidebar = localStorage.getItem(`${PREFIX}:sidebar`);
  const active = localStorage.getItem(`${PREFIX}:${userId}:active`) || null;
  return {
    sidebarOpen: sidebar == null ? true : sidebar === "1",
    expandedFolderIds: readList(`${PREFIX}:${userId}:expanded`),
    openTabs: readList(`${PREFIX}:${userId}:tabs`),
    activeTabId: active && !active.startsWith("tmp:") ? active : null,
    hiddenIds: readList(`${PREFIX}:${userId}:hidden`),
  };
}

export function persistEditorState(userId, state) {
  const tabs = state.openTabs.filter((id) => id && !id.startsWith("tmp:"));
  const active = state.activeTabId && !state.activeTabId.startsWith("tmp:") ? state.activeTabId : "";
  localStorage.setItem(`${PREFIX}:sidebar`, state.sidebarOpen ? "1" : "0");
  localStorage.setItem(`${PREFIX}:${userId}:expanded`, JSON.stringify(state.expandedFolderIds));
  localStorage.setItem(`${PREFIX}:${userId}:tabs`, JSON.stringify(tabs));
  localStorage.setItem(`${PREFIX}:${userId}:active`, active);
  localStorage.setItem(
    `${PREFIX}:${userId}:hidden`,
    JSON.stringify((state.hiddenIds ?? []).filter((id) => id && !id.startsWith("tmp:"))),
  );
}
