"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import {
  accessTokenFor,
  createSession,
  deleteSession,
  downloadPhoto,
  getSession,
  listPicked,
  PhotosError,
  safePickerUri,
  type PickedItem,
} from "@/lib/google-photos";
import { getChild, requireViewer } from "@/lib/session";
import { deleteMedia, filesFrom, savePhoto } from "@/lib/uploads";

async function context() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) throw new Error("No profile yet");
  return { viewer, child };
}
const done = () => revalidatePath("/", "layout");
const message = (e: unknown) => (e instanceof PhotosError ? e.message : "Something went wrong. Try again.");

/** A gallery photo of hers: not a document, not attached to a health entry or dose. */
const galleryPhoto = (id: string, childId: string) =>
  db.mediaItem.findFirst({
    where: { id, childId, kind: "PHOTO", healthLogs: { none: {} }, vaccineDoses: { none: {} } },
    select: { id: true, isFavorite: true },
  });

// ───────────── Google Photos Picker ─────────────

export type PickerStart =
  | { ok: true; id: string; pickerUri: string; pollMs: number; timeoutMs: number }
  | { ok: false; error: string; reauth?: boolean };

export async function startPicker(): Promise<PickerStart> {
  const { viewer } = await context();
  try {
    const token = await accessTokenFor(viewer.id);
    const s = await createSession(token);
    const uri = safePickerUri(s.pickerUri);
    if (!uri) return { ok: false, error: "Google Photos returned an unexpected address" };
    await db.photoPickerSession.create({
      data: { id: s.id, userId: viewer.id, pickerUri: uri, expireTime: s.expireTime ? new Date(s.expireTime) : null },
    });
    // "/autoclose" closes Google's tab once the parent taps Done.
    return { ok: true, id: s.id, pickerUri: `${uri.replace(/\/$/, "")}/autoclose`, pollMs: s.pollMs, timeoutMs: s.timeoutMs };
  } catch (e) {
    return { ok: false, error: message(e), reauth: e instanceof PhotosError && e.code === "reauth" };
  }
}

export type PickerPoll = { ready: boolean; error?: string };

/** Has the parent finished picking? */
export async function pollPicker(id: string): Promise<PickerPoll> {
  const { viewer } = await context();
  const row = await db.photoPickerSession.findFirst({ where: { id, userId: viewer.id, status: "PENDING" }, select: { id: true } });
  if (!row) return { ready: false, error: "That import has ended. Start again." };
  try {
    const s = await getSession(await accessTokenFor(viewer.id), id);
    return { ready: s.mediaItemsSet };
  } catch (e) {
    if (e instanceof PhotosError && e.code === "expired") {
      await db.photoPickerSession.update({ where: { id }, data: { status: "EXPIRED" } });
    }
    return { ready: false, error: message(e) };
  }
}

/** Stop waiting: forget the session here and at Google. */
export async function cancelPicker(id: string) {
  const { viewer } = await context();
  const row = await db.photoPickerSession.updateMany({
    where: { id, userId: viewer.id, status: "PENDING" },
    data: { status: "EXPIRED" },
  });
  if (row.count) await deleteSession(await accessTokenFor(viewer.id).catch(() => ""), id);
}

export type ImportResult =
  | { ok: true; imported: number; already: number; videos: number; failed: number }
  | { ok: false; error: string };

async function inBatches<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

/** Download what was picked into private storage. Each session imports once. */
export async function importPicked(id: string): Promise<ImportResult> {
  const { viewer, child } = await context();
  // PENDING → IMPORTING atomically, so a double tap can't import twice.
  const claimed = await db.photoPickerSession.updateMany({
    where: { id, userId: viewer.id, status: "PENDING" },
    data: { status: "IMPORTING" },
  });
  if (!claimed.count) return { ok: false, error: "That import has already run" };

  let token = "";
  try {
    token = await accessTokenFor(viewer.id);
    const picked = await listPicked(token, id);
    const photos = picked.filter((p) => p.type === "PHOTO");
    const videos = picked.length - photos.length;
    const known = new Set(
      (
        await db.mediaItem.findMany({
          where: { googleMediaId: { in: photos.map((p) => p.id) } },
          select: { googleMediaId: true },
        })
      ).map((m) => m.googleMediaId),
    );
    const fresh = photos.filter((p) => !known.has(p.id));

    let imported = 0;
    let failed = 0;
    await inBatches<PickedItem>(fresh, 3, async (p) => {
      try {
        const buf = await downloadPhoto(token, p);
        const takenAt = p.createTime ? new Date(p.createTime) : null;
        const saved = await savePhoto(buf, {
          childId: child.id,
          authorId: viewer.id,
          source: "GOOGLE_PHOTOS",
          googleMediaId: p.id,
          name: p.mediaFile.filename,
          takenAt: takenAt && !Number.isNaN(takenAt.getTime()) ? takenAt : null,
        });
        if (saved) imported++;
        else failed++;
      } catch (e) {
        console.error("photo import failed", e instanceof Error ? e.message : e);
        failed++;
      }
    });

    await db.photoPickerSession.update({
      where: { id },
      data: { status: "DONE", importedCount: imported, skippedCount: known.size + videos + failed },
    });
    await deleteSession(token, id);
    done();
    return { ok: true, imported, already: known.size, videos, failed };
  } catch (e) {
    await db.photoPickerSession.update({ where: { id }, data: { status: "FAILED", error: message(e) } });
    if (token) await deleteSession(token, id);
    return { ok: false, error: message(e) };
  }
}

// ───────────── Gallery ─────────────

export type UploadState = { ok?: boolean; error?: string; message?: string };

/** Add photos from this device. */
export async function uploadPhotos(_: UploadState, form: FormData): Promise<UploadState> {
  const { viewer, child } = await context();
  const { files, error } = await filesFrom(form);
  if (error) return { error };
  if (!files.length) return { error: "Choose a photo first" };
  let added = 0;
  const bad: string[] = [];
  for (const f of files) {
    const id = await savePhoto(Buffer.from(await f.arrayBuffer()), {
      childId: child.id,
      authorId: viewer.id,
      source: "UPLOAD",
      name: f.name,
    });
    if (id) added++;
    else bad.push(f.name);
  }
  if (added) done();
  if (bad.length) {
    return {
      ok: added > 0,
      error: `${bad.join(", ")} couldn't be read. Use a JPEG, PNG or WebP photo.`,
      message: added ? `${added} added` : undefined,
    };
  }
  return { ok: true, message: added === 1 ? "Photo added" : `${added} photos added` };
}

export async function toggleFavorite(id: string) {
  const { child } = await context();
  const item = await galleryPhoto(id, child.id);
  if (!item) return { error: "Not found" };
  await db.mediaItem.update({ where: { id }, data: { isFavorite: !item.isFavorite } });
  done();
  return { favorite: !item.isFavorite };
}

export async function saveCaption(id: string, caption: string) {
  const { child } = await context();
  if (!(await galleryPhoto(id, child.id))) return { error: "Not found" };
  const text = caption.trim().slice(0, 500);
  await db.mediaItem.update({ where: { id }, data: { caption: text || null } });
  done();
  return { ok: true };
}

/** Make this photo the portrait on the home page, or clear it with null. */
export async function setPortrait(id: string | null) {
  const { child } = await context();
  if (id && !(await galleryPhoto(id, child.id))) return { error: "Not found" };
  await db.childProfile.update({ where: { id: child.id }, data: { avatarMediaId: id } });
  done();
  return { ok: true };
}

export async function deletePhoto(id: string) {
  const { child } = await context();
  if (!(await galleryPhoto(id, child.id))) return { error: "Not found" };
  await deleteMedia([id]);
  done();
  return { ok: true };
}
