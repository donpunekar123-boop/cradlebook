/**
 * Signed "unlocked" cookie for the optional PIN app lock.
 *
 * Value: `<userId>.<expiresAtMs>.<hmac>` — HMAC-SHA256 keyed from AUTH_SECRET.
 * It is a browser-session cookie (no Max-Age), so closing the browser re-locks,
 * and `expiresAtMs` implements the inactivity timeout. Web Crypto only, so it
 * runs unchanged in proxy.ts, route handlers and server actions.
 */
export const UNLOCK_COOKIE = "nf_unlock";

/** Upper bound on an unlock when no inactivity timeout is configured. */
const DEFAULT_UNLOCK_MS = 12 * 60 * 60 * 1000;

const enc = new TextEncoder();
let keyPromise: Promise<CryptoKey> | null = null;

function getKey(): Promise<CryptoKey> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  keyPromise ??= crypto.subtle.importKey(
    "raw",
    enc.encode(`cradlebook:app-lock:v1:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  return keyPromise;
}

function b64url(buf: ArrayBuffer): string {
  return Buffer.from(buf).toString("base64url");
}

export function unlockTtlMs(lockAfterMinutes: number | null | undefined): number {
  return lockAfterMinutes && lockAfterMinutes > 0 ? lockAfterMinutes * 60_000 : DEFAULT_UNLOCK_MS;
}

export async function createUnlockToken(userId: string, ttlMs: number): Promise<string> {
  const payload = `${userId}.${Date.now() + ttlMs}`;
  const sig = await crypto.subtle.sign("HMAC", await getKey(), enc.encode(payload));
  return `${payload}.${b64url(sig)}`;
}

export async function verifyUnlockToken(
  token: string | undefined,
  userId: string,
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [uid, exp, sig] = parts;
  if (uid !== userId) return false;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  try {
    return await crypto.subtle.verify(
      "HMAC",
      await getKey(),
      Buffer.from(sig, "base64url"),
      enc.encode(`${uid}.${exp}`),
    );
  } catch {
    return false;
  }
}

export const unlockCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
