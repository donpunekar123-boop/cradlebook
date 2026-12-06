import "server-only";

import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const N = 1 << 15;
const KEYLEN = 32;
const OPTS: ScryptOptions = { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function derive(pin: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(pin, salt, KEYLEN, OPTS, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export const isValidPin = (pin: unknown): pin is string =>
  typeof pin === "string" && /^\d{4}$/.test(pin);

/** Returns `scrypt$N$salt$hash` (base64url). The PIN itself is never stored. */
export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(pin, salt);
  return `scrypt$${N}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const [alg, n, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || Number(n) !== N || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(pin, Buffer.from(salt, "base64url"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** 5 wrong tries → 5 min, 10 → 10 min, 15 → 20 min … capped at 24 h. */
export function lockoutFor(failedAttempts: number): number | null {
  if (failedAttempts === 0 || failedAttempts % 5 !== 0) return null;
  const rounds = failedAttempts / 5;
  return Math.min(5 * 60_000 * 2 ** (rounds - 1), 24 * 60 * 60_000);
}
