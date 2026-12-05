import { isValidEmail, normalizeEmail } from "@/lib/validators";
import {
  currentUser,
  delay,
  fail,
  now,
  publicUser,
  readDb,
  requireUser,
  setSession,
  uid,
  writeDb,
} from "./db";

function validateRegister(data) {
  const fields = {};
  const name = (data.name ?? "").trim();
  const username = (data.username ?? "").trim().toLowerCase();
  const email = normalizeEmail(data.email ?? "");
  const password = data.password ?? "";
  if (name.length < 1 || name.length > 50) fields.name = "El nombre debe tener entre 1 y 50 caracteres.";
  if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
    fields.username = "Usa de 3 a 30 caracteres: letras minúsculas, números, _ o -.";
  }
  if (!isValidEmail(email)) fields.email = "Introduce un email válido.";
  if (password.length < 8 || password.length > 128) {
    fields.password = "La contraseña debe tener al menos 8 caracteres.";
  }
  if (Object.keys(fields).length) {
    fail(400, "VALIDATION_ERROR", "Revisa los campos.", fields);
  }
  return { name, username, email, password };
}

export async function register(data) {
  await delay();
  const input = validateRegister(data);
  const db = readDb();
  if (db.users.some((user) => user.email === input.email)) {
    fail(409, "EMAIL_TAKEN", "Ese email ya tiene una cuenta.");
  }
  if (db.users.some((user) => user.username === input.username)) {
    fail(409, "USERNAME_TAKEN", "Ese nombre de usuario ya está en uso.");
  }
  const user = {
    id: uid(),
    name: input.name,
    username: input.username,
    email: input.email,
    password: input.password,
    createdAt: now(),
  };
  db.users.push(user);
  writeDb(db);
  setSession(user.id);
  return { user: publicUser(user) };
}

export async function login(data) {
  await delay();
  const email = normalizeEmail(data.email ?? "");
  const db = readDb();
  const user = db.users.find((item) => item.email === email && item.password === data.password);
  if (!user) fail(401, "INVALID_CREDENTIALS", "Email o contraseña incorrectos.");
  setSession(user.id);
  return { user: publicUser(user) };
}

export async function logout() {
  await delay();
  setSession(null);
  return null;
}

export async function getMe() {
  await delay();
  const db = readDb();
  const user = currentUser(db);
  if (!user) fail(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
  return { user: publicUser(user) };
}

export async function updateMe(data) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  if (data.name != null) {
    const name = data.name.trim();
    if (name.length < 1 || name.length > 50) {
      fail(400, "VALIDATION_ERROR", "Revisa los campos.", {
        name: "El nombre debe tener entre 1 y 50 caracteres.",
      });
    }
    user.name = name;
  }
  if (data.username != null) {
    const username = data.username.trim().toLowerCase();
    if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
      fail(400, "VALIDATION_ERROR", "Revisa los campos.", {
        username: "Usa de 3 a 30 caracteres: letras minúsculas, números, _ o -.",
      });
    }
    if (db.users.some((item) => item.username === username && item.id !== user.id)) {
      fail(409, "USERNAME_TAKEN", "Ese nombre de usuario ya está en uso.");
    }
    user.username = username;
  }
  writeDb(db);
  return { user: publicUser(user) };
}

export async function checkUsername(username) {
  await delay();
  const value = (username ?? "").trim().toLowerCase();
  const db = readDb();
  const me = currentUser(db);
  if (!/^[a-z0-9_-]{3,30}$/.test(value)) return { available: false };
  if (me?.username === value) return { available: true };
  return { available: !db.users.some((user) => user.username === value) };
}

export async function deleteMe(confirmation) {
  await delay();
  const db = readDb();
  const user = requireUser(db);
  if (confirmation !== `Eliminar ${user.username}`) {
    fail(400, "INVALID_CONFIRMATION", "La confirmación no coincide.");
  }
  const ownedIds = new Set(db.documents.filter((item) => item.userId === user.id).map((item) => item.id));
  db.users = db.users.filter((item) => item.id !== user.id);
  db.folders = db.folders.filter((item) => item.userId !== user.id);
  db.documents = db.documents.filter((item) => item.userId !== user.id);
  db.members = (db.members ?? []).filter(
    (item) => item.userId !== user.id && !ownedIds.has(item.documentId),
  );
  writeDb(db);
  setSession(null);
  return null;
}
