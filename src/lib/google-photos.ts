import "server-only";

import { db } from "@/lib/db";

/**
 * Google Photos Picker API client.
 * https://developers.google.com/photos/picker/reference/rest
 *
 * The Picker only ever sees what a parent picks in Google's own UI, and the
 * scope is read-only. Tokens never leave the server: the browser gets the
 * picker URL and a session id, nothing else.
 */

const PICKER_API = "https://photospicker.googleapis.com/v1";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

/**
 * Local end-to-end tests point these at a mock server. Only http://localhost
 * is honoured, so a stray variable can never send tokens to another host.
 */
function local(name: string) {
  const v = process.env[name];
  return v && /^http:\/\/(localhost|127\.0\.0\.1):\d+(\/|$)/.test(v) ? v.replace(/\/$/, "") : null;
}
const api = () => local("GOOGLE_PICKER_API_TEST") ?? PICKER_API;
const tokenUrl = () => local("GOOGLE_TOKEN_URL_TEST") ?? TOKEN_URL;

export class PhotosError extends Error {
  constructor(
    message: string,
    readonly code: "reauth" | "expired" | "failed" = "failed",
  ) {
    super(message);
  }
}

/** A usable access token for this parent, refreshed when it is about to expire. */
export async function accessTokenFor(userId: string): Promise<string> {
  const acc = await db.account.findFirst({
    where: { userId, provider: "google" },
    select: { providerAccountId: true, access_token: true, refresh_token: true, expires_at: true, scope: true },
  });
  if (!acc) throw new PhotosError("Sign in with Google again to import photos", "reauth");
  if (acc.scope && !acc.scope.includes("photospicker.mediaitems.readonly")) {
    throw new PhotosError("Google Photos access wasn't granted. Sign out and sign in again, and allow it.", "reauth");
  }
  const now = Math.floor(Date.now() / 1000);
  if (acc.access_token && acc.expires_at && acc.expires_at - 60 > now) return acc.access_token;
  if (!acc.refresh_token) throw new PhotosError("Sign out and sign in again to reconnect Google Photos", "reauth");

  const res = await fetch(tokenUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: acc.refresh_token,
      client_id: process.env.AUTH_GOOGLE_ID ?? "",
      client_secret: process.env.AUTH_GOOGLE_SECRET ?? "",
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    // invalid_grant: the parent revoked access or the token aged out.
    throw new PhotosError("Sign out and sign in again to reconnect Google Photos", "reauth");
  }
  const t = (await res.json()) as { access_token: string; expires_in?: number; scope?: string };
  await db.account.update({
    where: { provider_providerAccountId: { provider: "google", providerAccountId: acc.providerAccountId } },
    data: { access_token: t.access_token, expires_at: now + (t.expires_in ?? 3600), ...(t.scope ? { scope: t.scope } : {}) },
  });
  return t.access_token;
}

async function call<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${api()}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 403) throw new PhotosError("Sign out and sign in again to reconnect Google Photos", "reauth");
  if (res.status === 404) throw new PhotosError("That import has expired. Start again.", "expired");
  if (!res.ok) throw new PhotosError("Google Photos didn't respond. Try again in a moment.");
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** "5s" or "3.5s" → milliseconds. */
const seconds = (d?: string) => (d ? Math.round(parseFloat(d) * 1000) : undefined);

export type PickerSession = {
  id: string;
  pickerUri: string;
  mediaItemsSet: boolean;
  expireTime?: string;
  pollMs: number;
  timeoutMs: number;
};

type RawSession = {
  id: string;
  pickerUri: string;
  mediaItemsSet?: boolean;
  expireTime?: string;
  pollingConfig?: { pollInterval?: string; timeoutIn?: string };
};

const toSession = (s: RawSession): PickerSession => ({
  id: s.id,
  pickerUri: s.pickerUri,
  mediaItemsSet: Boolean(s.mediaItemsSet),
  expireTime: s.expireTime,
  // Respect Google's polling advice, within sensible bounds.
  pollMs: Math.min(Math.max(seconds(s.pollingConfig?.pollInterval) ?? 4000, 2000), 15000),
  timeoutMs: seconds(s.pollingConfig?.timeoutIn) ?? 30 * 60 * 1000,
});

export async function createSession(token: string) {
  return toSession(await call<RawSession>(token, "/sessions", { method: "POST", body: "{}" }));
}

export async function getSession(token: string, id: string) {
  return toSession(await call<RawSession>(token, `/sessions/${encodeURIComponent(id)}`));
}

/** Google asks apps to delete sessions once the picked items are imported. */
export async function deleteSession(token: string, id: string) {
  await call(token, `/sessions/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => undefined);
}

export type PickedItem = {
  id: string;
  createTime?: string;
  type: "PHOTO" | "VIDEO" | "TYPE_UNSPECIFIED";
  mediaFile: { baseUrl: string; mimeType?: string; filename?: string };
};

export async function listPicked(token: string, sessionId: string): Promise<PickedItem[]> {
  const items: PickedItem[] = [];
  let pageToken = "";
  do {
    const q = new URLSearchParams({ sessionId, pageSize: "100", ...(pageToken ? { pageToken } : {}) });
    const page = await call<{ mediaItems?: PickedItem[]; nextPageToken?: string }>(token, `/mediaItems?${q}`);
    items.push(...(page.mediaItems ?? []));
    pageToken = page.nextPageToken ?? "";
  } while (pageToken && items.length < 2000);
  return items;
}

/** Only Google's photo hosts (or the local test server) may be fetched. */
function safeBaseUrl(raw: string) {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const test = local("GOOGLE_PICKER_API_TEST");
  if (test && u.origin === new URL(test).origin) return u;
  if (u.protocol !== "https:") return null;
  return u.hostname === "googleusercontent.com" || u.hostname.endsWith(".googleusercontent.com") ? u : null;
}

/** A picker URL that only ever points at Google Photos (or the test server). */
export function safePickerUri(raw: string) {
  try {
    const u = new URL(raw);
    const test = local("GOOGLE_PICKER_API_TEST");
    if (test && u.origin === new URL(test).origin) return u.toString();
    return u.protocol === "https:" && (u.hostname === "photos.google.com" || u.hostname.endsWith(".google.com")) ? u.toString() : null;
  } catch {
    return null;
  }
}

export const MAX_IMPORT_BYTES = 40 * 1024 * 1024;

/**
 * Download one picked photo. "=w4096-h4096" asks Google for the full image,
 * capped at 4096px on the long edge, which keeps the files keepsake-sized.
 */
export async function downloadPhoto(token: string, item: PickedItem): Promise<Buffer> {
  const base = safeBaseUrl(item.mediaFile.baseUrl);
  if (!base) throw new PhotosError("Unexpected download address");
  const res = await fetch(`${base.toString()}=w4096-h4096`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
  });
  if (!res.ok || !res.body) throw new PhotosError("A photo couldn't be downloaded");
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_IMPORT_BYTES) throw new PhotosError("A photo is too large");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > MAX_IMPORT_BYTES) throw new PhotosError("A photo is too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
