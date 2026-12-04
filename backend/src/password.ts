import { randomBytes } from "node:crypto";
import argon2 from "argon2";

const options: argon2.Options = { type: argon2.argon2id };

export function hashPassword(password: string) {
  return argon2.hash(password, options);
}

export function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password);
}

let dummyHash: Promise<string> | null = null;

export function dummyPasswordHash() {
  dummyHash ??= hashPassword(randomBytes(32).toString("hex"));
  return dummyHash;
}
