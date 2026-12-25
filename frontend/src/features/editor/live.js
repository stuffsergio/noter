import { HocuspocusProvider } from "@hocuspocus/provider";
import * as Y from "yjs";
import { setLiveDocument, setLiveRetry } from "./autosave";
import { useEditorStore } from "./store";

const COLORS = ["#2a438d", "#1e8e3e", "#d93025", "#b06000", "#6b3fa0", "#0f766e", "#9a3412"];

const providersById = new Map();

export function getLiveProvider(id) {
  return providersById.get(id) ?? null;
}

export function colorFor(id) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export function collaborationUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/collaboration`;
}

export function openCollabSession({ id, user, onPhase, onPeers }) {
  const ydoc = new Y.Doc();
  const provider = new HocuspocusProvider({
    url: collaborationUrl(),
    name: id,
    document: ydoc,
  });
  const presence = {
    id: user?.id || "",
    name: user?.name?.trim() || "Alguien",
    color: colorFor(user?.id || user?.name || "noter"),
  };
  provider.setAwarenessField("user", presence);
  publishPeers();
  providersById.set(id, provider);
  setLiveDocument(id, true);
  setLiveRetry(id, () => {
    useEditorStore.getState().setSaveStatus(id, "saving");
    provider.connect();
  });

  let connected = false;
  let seeded = false;
  let errorTimer = 0;
  let saveTimer = 0;

  function later(run) {
    queueMicrotask(run);
  }

  function publishPeers() {
    const ids = [];
    const peers = [];
    provider.awareness?.getStates().forEach((state, clientId) => {
      const person = state?.user;
      if (!person?.id) return;
      if (!ids.includes(person.id)) ids.push(person.id);
      if (clientId !== provider.awareness.clientID && person.name) peers.push(person);
    });
    useEditorStore.getState().setPresence(id, ids);
    later(() => onPeers(peers));
  }

  function markSaved() {
    window.clearTimeout(saveTimer);
    later(() => useEditorStore.getState().setSaveStatus(id, "saved"));
  }

  function onStatus({ status }) {
    connected = status === "connected";
    if (status === "connected") {
      window.clearTimeout(errorTimer);
      return;
    }
    if (status === "connecting") {
      later(() => useEditorStore.getState().setSaveStatus(id, "saving"));
      return;
    }
    window.clearTimeout(errorTimer);
    errorTimer = window.setTimeout(() => {
      if (connected) return;
      useEditorStore.getState().setSaveStatus(id, "error");
      onPhase("error");
    }, 1500);
  }

  function onSynced({ state }) {
    if (!state) return;
    markSaved();
    later(() => onPhase("ready"));
    publishPeers();
  }

  provider.on("status", onStatus);
  provider.on("synced", onSynced);
  provider.on("awarenessUpdate", publishPeers);

  let closed = false;
  return {
    ydoc,
    provider,
    user: presence,
    seed(editor, content, hasYjs) {
      if (hasYjs || seeded) return;
      seeded = true;
      editor.commands.setContent(content);
    },
    noteLocalChange() {
      if (!connected) return;
      useEditorStore.getState().setSaveStatus(id, "saving");
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        if (connected) useEditorStore.getState().setSaveStatus(id, "saved");
      }, 600);
    },
    destroy() {
      if (closed) return;
      closed = true;
      window.clearTimeout(errorTimer);
      window.clearTimeout(saveTimer);
      provider.destroy();
      providersById.delete(id);
      setLiveDocument(id, false);
      setLiveRetry(id, null);
      useEditorStore.getState().clearPresence(id);
    },
  };
}
