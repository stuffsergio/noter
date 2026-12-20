export function isOwnerRole(role) {
  return role === "owner";
}

export function isGuestRole(role) {
  return role === "editor" || role === "viewer";
}

export function canEditRole(role) {
  return role === "owner" || role === "editor";
}

export function accessRole(role) {
  if (role === "owner" || role === "viewer" || role === "editor") return role;
  return "owner";
}

export function roleLabel(role) {
  if (role === "owner") return "Puede gestionar";
  if (role === "viewer") return "Solo lectura";
  return "Puede editar";
}
