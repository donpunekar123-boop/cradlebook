import "server-only";

import sharp from "sharp";

import { db } from "@/lib/db";
import { newKey, putFile, removeFile, takeIncoming, thumbKeyFor, viewKeyFor } from "@/lib/storage";

import { blobField, MAX_FILE_BYTES, MAX_FILES } from "@/lib/upload-rules";

type Sniffed = { mime: string; ext: string; image: boolean };

/** File type from the bytes themselves; the browser-supplied type and name are ignored. */
export function sniff(buf: Buffer): Sniffed | null {
  const at = (i: number, ...bytes: number[]) => bytes.every((b, j) => buf[i + j] === b);
  const ascii = (i: number, s: string) => buf.subarray(i, i + s.length).toString("latin1") === s;
  if (at(0, 0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: "jpg", image: true };
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { mime: "image/png", ext: "png", image: true };
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return { mime: "image/webp", ext: "webp", image: true };
  if (ascii(0, "%PDF-")) return { mime: "application/pdf", ext: "pdf", image: false };
  if (ascii(4, "ftyp")) {
    const brand = buf.subarray(8, 12).toString("latin1");
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) return { mime: "image/heic", ext: "heic", image: true };
  }
  return null;
}

export type UploadError = { file: string; message: string };

/**
 * Files the browser uploaded straight to private Blob storage (on Vercel, where
 * a request body is capped at 4.5 MB). The form carries {p: pathname, n: name}
 * for each; the incoming copy is read and deleted here.
 */
async function directUploads(form: FormData, field: string): Promise<File[] | { error: string }> {
  const refs = form.getAll(blobField(field)).filter((v): v is string => typeof v === "string" && v.length > 0);
  if (refs.length > MAX_FILES) return { error: `Attach up to ${MAX_FILES} files at a time` };
  const files: File[] = [];
  for (const raw of refs) {
    let ref: { p?: unknown; n?: unknown };
    try {
      ref = JSON.parse(raw);
    } catch {
      continue;
    }
    const name = typeof ref.n === "string" && ref.n ? ref.n.slice(0, 200) : "file";
    const buf = typeof ref.p === "string" ? await takeIncoming(ref.p) : null;
    if (!buf) return { error: `${name} didn't finish uploading. Try again.` };
    files.push(new File([new Uint8Array(buf)], name));
  }
  return files;
}

/** The non-empty files of a form field, checked for count and size. */
export async function filesFrom(form: FormData, field = "files"): Promise<{ files: File[]; error?: string }> {
  const direct = await directUploads(form, field);
  if ("error" in direct) return { files: [], error: direct.error };
  const files = [...form.getAll(field).filter((f): f is File => f instanceof File && f.size > 0), ...direct];
  if (files.length > MAX_FILES) return { files: [], error: `Attach up to ${MAX_FILES} files at a time` };
  const big = files.find((f) => f.size > MAX_FILE_BYTES);
  if (big) return { files: [], error: `${big.name} is over 10 MB` };
  return { files };
}

/**
 * Store files privately and create their MediaItem rows. Images are auto-rotated,
 * and a small WebP thumbnail is made when the format can be decoded. Location
 * and other EXIF data are dropped from the stored image.
 */
export type PreparedUpload = { buf: Buffer; type: Sniffed; name: string };

/** Read and type-check files before anything is saved. */
export async function prepareUploads(files: File[]): Promise<{ prepared: PreparedUpload[]; error?: string }> {
  const prepared: PreparedUpload[] = [];
  for (const f of files) {
    const buf = Buffer.from(await f.arrayBuffer());
    const type = sniff(buf);
    if (!type) return { prepared: [], error: `${f.name} isn't a photo or PDF` };
    prepared.push({ buf, type, name: f.name.slice(0, 200) });
  }
  return { prepared };
}

/** Read the form's files, check count, size and type. One call for actions. */
export async function uploadsFrom(form: FormData, field = "files") {
  const { files, error } = await filesFrom(form, field);
  if (error) return { prepared: [] as PreparedUpload[], error };
  return prepareUploads(files);
}

export async function saveUploads(
  prepared: PreparedUpload[],
  opts: { childId: string; authorId: string; link?: { healthLogId?: string; vaccineRecordId?: string } },
): Promise<{ ids: string[]; error?: string }> {
  const ids: string[] = [];
  const written: string[] = [];
  try {
    for (const { buf, type, name } of prepared) {
      let data = buf;
      let width: number | undefined;
      let height: number | undefined;
      let thumb: Buffer | undefined;
      if (type.image && type.ext !== "heic") {
        // Re-encode: applies EXIF orientation, then strips metadata (GPS, device).
        const img = sharp(buf, { failOn: "error" }).rotate();
        const out = await img.toBuffer({ resolveWithObject: true });
        data = out.data;
        width = out.info.width;
        height = out.info.height;
        thumb = await sharp(data).resize(480, 480, { fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
      }
      const key = newKey(type.ext);
      await putFile(key, data);
      written.push(key);
      let thumbnailKey: string | null = null;
      if (thumb) {
        thumbnailKey = thumbKeyFor(key);
        await putFile(thumbnailKey, thumb);
        written.push(thumbnailKey);
      }
      const { healthLogId, vaccineRecordId } = opts.link ?? {};
      const item = await db.mediaItem.create({
        data: {
          childId: opts.childId,
          authorId: opts.authorId,
          kind: type.image ? "PHOTO" : "DOCUMENT",
          source: "UPLOAD",
          storageKey: key,
          thumbnailKey,
          mimeType: type.mime,
          byteSize: data.length,
          width,
          height,
          originalName: name,
          ...(healthLogId ? { healthLogs: { connect: { id: healthLogId } } } : {}),
          ...(vaccineRecordId ? { vaccineDoses: { connect: { id: vaccineRecordId } } } : {}),
        },
        select: { id: true },
      });
      ids.push(item.id);
    }
  } catch (e) {
    await Promise.all(written.map((k) => removeFile(k)));
    if (ids.length) await db.mediaItem.deleteMany({ where: { id: { in: ids } } });
    console.error("upload failed", e);
    return { ids: [], error: "That file couldn't be read. Try a different photo or PDF." };
  }
  return { ids };
}

/** Delete media rows and their files. */
export async function deleteMedia(ids: string[]) {
  if (!ids.length) return;
  const items = await db.mediaItem.findMany({ where: { id: { in: ids } }, select: { id: true, storageKey: true, thumbnailKey: true } });
  await db.mediaItem.deleteMany({ where: { id: { in: items.map((i) => i.id) } } });
  await Promise.all(items.flatMap((i) => [removeFile(i.storageKey), removeFile(i.thumbnailKey), removeFile(viewKeyFor(i.storageKey))]));
}

/**
 * Earliest EXIF timestamp ("YYYY:MM:DD HH:MM:SS"), read before the metadata is
 * stripped. The earliest one is the moment the photo was taken; later ones are edits.
 */
function exifTakenAt(exif?: Buffer): Date | null {
  if (!exif) return null;
  const found = exif.toString("latin1").match(/\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/g) ?? [];
  const dates = found
    .map((s) => new Date(`${s.slice(0, 10).replace(/:/g, "-")}T${s.slice(11)}Z`))
    .filter((d) => !Number.isNaN(d.getTime()) && d.getUTCFullYear() > 1990 && d.getTime() <= Date.now() + 86_400_000);
  return dates.length ? new Date(Math.min(...dates.map((d) => d.getTime()))) : null;
}

/**
 * Store one gallery photo: auto-rotated, metadata stripped, a 480px WebP
 * thumbnail and a tiny blurred placeholder for the grid. Returns the new id,
 * or null when the image can't be decoded.
 */
export async function savePhoto(
  buf: Buffer,
  opts: {
    childId: string;
    authorId: string;
    source: "UPLOAD" | "GOOGLE_PHOTOS";
    name?: string;
    googleMediaId?: string;
    takenAt?: Date | null;
  },
): Promise<string | null> {
  const type = sniff(buf);
  if (!type?.image || type.ext === "heic") return null;
  const written: string[] = [];
  try {
    const meta = await sharp(buf, { failOn: "error" }).metadata();
    const out = await sharp(buf, { failOn: "error" }).rotate().toBuffer({ resolveWithObject: true });
    const thumb = await sharp(out.data).resize(480, 480, { fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
    const blur = await sharp(out.data).resize(16, 16, { fit: "inside" }).webp({ quality: 40 }).toBuffer();
    const view = await sharp(out.data).resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();

    const key = newKey(type.ext);
    await putFile(key, out.data);
    written.push(key);
    const thumbnailKey = thumbKeyFor(key);
    await putFile(thumbnailKey, thumb);
    written.push(thumbnailKey);
    await putFile(viewKeyFor(key), view);
    written.push(viewKeyFor(key));

    const item = await db.mediaItem.create({
      data: {
        childId: opts.childId,
        authorId: opts.authorId,
        kind: "PHOTO",
        source: opts.source,
        googleMediaId: opts.googleMediaId,
        storageKey: key,
        thumbnailKey,
        mimeType: type.mime,
        byteSize: out.data.length,
        width: out.info.width,
        height: out.info.height,
        blurDataUrl: `data:image/webp;base64,${blur.toString("base64")}`,
        originalName: opts.name?.slice(0, 200),
        // Always set, so the gallery can order and group by it.
        takenAt: opts.takenAt ?? exifTakenAt(meta.exif) ?? new Date(),
      },
      select: { id: true },
    });
    return item.id;
  } catch (e) {
    await Promise.all(written.map((k) => removeFile(k)));
    console.error("photo save failed", e);
    return null;
  }
}
