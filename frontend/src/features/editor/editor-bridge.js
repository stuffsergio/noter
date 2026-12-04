const bridges = new Map();

function bridgeFor(id) {
  let bridge = bridges.get(id);
  if (!bridge) {
    bridge = {
      armed: false,
      editor: null,
      onSlash: () => {},
      onKey: () => false,
      setIndex: () => {},
    };
    bridges.set(id, bridge);
  }
  return bridge;
}

export function emitSlash(id, payload) {
  bridges.get(id)?.onSlash(payload);
}

export function emitKey(id, event) {
  return bridges.get(id)?.onKey(event) ?? false;
}

export function setBridgeHandlers(id, handlers) {
  const bridge = bridgeFor(id);
  bridge.onSlash = handlers.onSlash;
  bridge.onKey = handlers.onKey;
  bridge.setIndex = handlers.setIndex;
}

export function setBridgeEditor(id, editor) {
  const bridge = bridgeFor(id);
  bridge.editor = editor;
}

export function setBridgeArmed(id, armed) {
  const bridge = bridges.get(id);
  if (bridge) bridge.armed = armed;
}

export function isBridgeArmed(id) {
  return Boolean(bridges.get(id)?.armed);
}

export function getBridge(id) {
  return bridges.get(id) ?? null;
}

export function dropBridge(id) {
  bridges.delete(id);
}
