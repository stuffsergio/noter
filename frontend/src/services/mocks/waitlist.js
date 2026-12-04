import { normalizeEmail, isValidEmail } from "@/lib/validators";
import { delay, fail, readDb, writeDb } from "./db";

export async function joinWaitlist(email) {
  await delay();
  const value = normalizeEmail(email);
  if (!isValidEmail(value) || value.includes("error@")) {
    if (value.includes("error@")) {
      fail(500, "INTERNAL_ERROR", "Algo ha fallado. Inténtalo de nuevo.");
    }
    fail(400, "INVALID_EMAIL", "Introduce un email válido.");
  }
  const db = readDb();
  if (db.waitlist.includes(value)) {
    fail(409, "ALREADY_REGISTERED", "Este email ya está en la lista.");
  }
  db.waitlist.push(value);
  writeDb(db);
  return { message: "Te has unido a la lista de espera" };
}

export async function getWaitlistCount() {
  await delay();
  const db = readDb();
  return { count: db.waitlistBase + db.waitlist.length };
}
