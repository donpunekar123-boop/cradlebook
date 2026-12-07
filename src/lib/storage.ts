import "server-only";

import { del, get, put } from "@vercel/blob";
import { randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

/**
 * Private file storage. Keys are random and opaque, e.g. "ab/ab12…f9.jpg";
 * nothing user-supplied ever reaches a path. Files are only ever served by the
 * authenticated /api/media/[id] route.
 *
 * Two backends, chosen by the environment:
 *  - Vercel Blob, in a PRIVATE store, when BLOB_READ_WRITE_TOKEN is set (Vercel
 *    deployments). Private blobs have no public URL; reading needs the token.
 *  - Local disk under UPLOAD_DIR (default ./storage, outside /public and
 *    gitignored) everywhere else: local development and the Docker server.
 */
export const usesBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const BLOB_PREFIX = "media/";

// The turbopackIgnore hints keep the bundler from tracing these runtime paths,
// which would otherwise pull the whole project (and any local ./storage) into
// the server build output.
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./storage");
const KEY = /^[0-9a-f]{2}\/[0-9a-f]{32}(?:\.thumb|\.view)?\.[a-z0-9]{2,5}$/;

function checkKey(key: string): string {
  if (!KEY.test(key)) throw new Error("Invalid storage key");
  return key;
}

function resolveKey(key: string): string {
  checkKey(key);
  const full = path.join(/*turbopackIgnore: true*/ ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Invalid storage key");
  return full;
}

export function newKey(ext: string): string {
  const id = randomBytes(16).toString("hex");
  return `${id.slice(0, 2)}/${id}.${ext}`;
}

export const thumbKeyFor = (key: string) => key.replace(/\.[a-z0-9]+$/, ".thumb.webp");
/** A screen-sized copy (1600px WebP) for the photo viewer and the home portrait. */
export const viewKeyFor = (key: string) => key.replace(/\.[a-z0-9]+$/, ".view.webp");

export async function putFile(key: string, data: Buffer): Promise<void> {
  if (usesBlob) {
    await put(BLOB_PREFIX + checkKey(key), data, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return;
  }
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true, mode: 0o700 });
  await writeFile(full, data, { mode: 0o600, flag: "wx" });
}

export async function readStream(key: string): Promise<{ stream: ReadableStream; size: number } | null> {
  if (usesBlob) {
    try {
      const res = await get(BLOB_PREFIX + checkKey(key), { access: "private" });
      if (!res || res.statusCode !== 200) return null;
      return { stream: res.stream, size: res.blob.size };
    } catch (e) {
      console.error("blob read failed", e);
      return null;
    }
  }
  const full = resolveKey(key);
  try {
    const { size } = await stat(full);
    return { stream: Readable.toWeb(createReadStream(full)) as ReadableStream, size };
  } catch {
    return null;
  }
}

/** Bytes start..end (inclusive) of a stored file, for HTTP range requests (audio seeking on Safari). */
export async function readRange(key: string, start: number, end: number): Promise<ReadableStream | null> {
  if (usesBlob) {
    // Blob has no byte-range read here, so fetch the recording and slice it (audio is capped at 25 MB).
    try {
      const res = await get(BLOB_PREFIX + checkKey(key), { access: "private", useCache: false });
      if (!res || res.statusCode !== 200) return null;
      const buf = Buffer.from(await new Response(res.stream).arrayBuffer());
      return new Response(buf.subarray(start, end + 1)).body;
    } catch (e) {
      console.error("blob range read failed", e);
      return null;
    }
  }
  const full = resolveKey(key);
  try {
    await stat(full);
    return Readable.toWeb(createReadStream(full, { start, end })) as ReadableStream;
  } catch {
    return null;
  }
}

export async function removeFile(key: string | null | undefined): Promise<void> {
  if (!key) return;
  if (usesBlob) {
    // del() succeeds for blobs that don't exist (e.g. a photo with no view copy).
    await del(BLOB_PREFIX + checkKey(key));
    return;
  }
  await rm(resolveKey(key), { force: true });
}

const INCOMING = /^incoming\/[A-Za-z0-9-]{8,100}$/;

/**
 * Read and delete a file the browser uploaded straight to Blob (see
 * /api/uploads). Returns null for anything that isn't a valid incoming path.
 */
export async function takeIncoming(pathname: string): Promise<Buffer | null> {
  if (!usesBlob || !INCOMING.test(pathname)) return null;
  try {
    const res = await get(pathname, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return null;
    return Buffer.from(await new Response(res.stream).arrayBuffer());
  } catch (e) {
    console.error("incoming read failed", e);
    return null;
  } finally {
    await del(pathname).catch(() => {});
  }
}
