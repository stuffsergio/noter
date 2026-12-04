import { ApiError } from "../api/client";

const DB_KEY = "noter-mock-db";
const SESSION_KEY = "noter-mock-session";

function emptyDb() {
  return {
    waitlistBase: 128,
    waitlist: [],
    users: [],
    folders: [],
    documents: [],
  };
}

export function delay() {
  const ms = 400 + Math.random() * 500;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function readDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDb();
    return { ...emptyDb(), ...JSON.parse(raw) };
  } catch {
    return emptyDb();
  }
}

export function writeDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function uid() {
  return crypto.randomUUID();
}

export function now() {
  return new Date().toISOString();
}

export function fail(status, code, message, fields) {
  throw new ApiError(status, code, message, fields);
}

export function currentUser(db) {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  return db.users.find((user) => user.id === id) ?? null;
}

export function requireUser(db) {
  const user = currentUser(db);
  if (!user) fail(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
  return user;
}

export function setSession(userId) {
  if (userId) localStorage.setItem(SESSION_KEY, userId);
  else localStorage.removeItem(SESSION_KEY);
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
  };
}
