import "server-only";

import { randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

/**
 * Private file storage on local disk, under UPLOAD_DIR (default ./storage),
 * which is outside /public and gitignored. Files are only ever served by the
 * authenticated /api/media/[id] route. Keys are random and opaque, e.g.
 * "ab/ab12…f9.jpg"; nothing user-supplied ever reaches a path.
 */
// The turbopackIgnore hints keep the bundler from tracing these runtime paths,
// which would otherwise pull the whole project (and any local ./storage) into
// the server build output.
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./storage");
const KEY = /^[0-9a-f]{2}\/[0-9a-f]{32}(?:\.thumb|\.view)?\.[a-z0-9]{2,5}$/;

function resolveKey(key: string): string {
  if (!KEY.test(key)) throw new Error("Invalid storage key");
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
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true, mode: 0o700 });
  await writeFile(full, data, { mode: 0o600, flag: "wx" });
}

export async function readStream(key: string): Promise<{ stream: ReadableStream; size: number } | null> {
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
  await rm(resolveKey(key), { force: true });
}
