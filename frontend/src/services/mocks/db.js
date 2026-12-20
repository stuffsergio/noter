import { randomId } from "@/lib/id";
import { ApiError } from "../api/client";

const DB_KEY = "noter-mock-db";
const SESSION_KEY = "noter-mock-session";

export const FIXTURE_ANA_ID = "fixture-ana";

function emptyDb() {
  return {
    waitlistBase: 128,
    waitlist: [],
    users: [],
    folders: [],
    documents: [],
    members: [],
    invites: [],
  };
}

function ensureShareFixtures(db) {
  if (!Array.isArray(db.members)) db.members = [];
  if (!Array.isArray(db.invites)) db.invites = [];
  if (!Array.isArray(db.users)) db.users = [];
  const hasAna = db.users.some((user) => user.username === "ana" || user.email === "ana@noter.dev");
  if (!hasAna) {
    db.users.push({
      id: FIXTURE_ANA_ID,
      name: "Ana",
      username: "ana",
      email: "ana@noter.dev",
      password: "noter-ana",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
  }
}

export function delay() {
  const ms = 400 + Math.random() * 500;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function readDb() {
  let db;
  try {
    const raw = localStorage.getItem(DB_KEY);
    db = raw ? { ...emptyDb(), ...JSON.parse(raw) } : emptyDb();
  } catch {
    db = emptyDb();
  }
  ensureShareFixtures(db);
  return db;
}

export function writeDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function uid() {
  return randomId();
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
