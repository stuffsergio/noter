let session = null;

export function setDragSession(value) {
  session = value;
}

export function getDragSession() {
  return session;
}

export function clearDragSession() {
  const current = session;
  session = null;
  return current;
}
