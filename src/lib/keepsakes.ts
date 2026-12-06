import "server-only";

import type { z } from "zod";

import { db } from "@/lib/db";
import { loggedByFor } from "@/lib/feeding";
import type { Viewer } from "@/lib/session";
import { newKey, putFile, removeFile } from "@/lib/storage";
import type { audioMetaSchema, audioPatchSchema, letterSchema, toothSchema } from "@/lib/validation/keepsakes";

/**
 * Teeth, voice recordings and letters. Shared by the server actions and the
 * /api/keepsakes routes; callers authenticate first. Attribution always comes
 * from the signed-in parent.
 */

// ───────────── Teeth ─────────────

export const listTeeth = (childId: string) => db.toothRecord.findMany({ where: { childId } });

export function saveTooth(childId: string, viewer: Viewer, v: z.output<typeof toothSchema>) {
  const data = {
    status: v.status,
    eruptedDate: v.eruptedDate,
    symptoms: v.symptoms ?? null,
    remedyNotes: v.remedyNotes ?? null,
    loggedBy: loggedByFor(viewer),
  };
  return db.toothRecord.upsert({
    where: { childId_toothCode: { childId, toothCode: v.toothCode } },
    create: { childId, toothCode: v.toothCode, ...data },
    update: data,
  });
}

// ───────────── Voices ─────────────

export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

/** Recognise the container from its first bytes, never from the client's word. */
export function sniffAudio(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  if (buf.readUInt32BE(0) === 0x1a45dfa3) return { mime: "audio/webm", ext: "webm" };
  if (buf.toString("latin1", 4, 8) === "ftyp") return { mime: "audio/mp4", ext: "m4a" };
  if (buf.toString("latin1", 0, 4) === "OggS") return { mime: "audio/ogg", ext: "ogg" };
  if (buf.toString("latin1", 0, 3) === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return { mime: "audio/mpeg", ext: "mp3" };
  if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WAVE") return { mime: "audio/wav", ext: "wav" };
  return null;
}

export class AudioError extends Error {}

export async function saveAudio(childId: string, viewer: Viewer, file: File, meta: z.output<typeof audioMetaSchema>) {
  if (file.size === 0) throw new AudioError("That recording is empty");
  if (file.size > MAX_AUDIO_BYTES) throw new AudioError("That recording is over 25 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniffAudio(buf);
  if (!kind) throw new AudioError("That file isn't a recording this app can play");
  const key = newKey(kind.ext);
  await putFile(key, buf);
  try {
    return await db.audioKeepsake.create({
      data: {
        childId,
        title: meta.title,
        category: meta.category,
        notes: meta.notes ?? null,
        recordedAt: meta.recordedAt,
        durationSeconds: meta.durationSeconds,
        storageKey: key,
        mimeType: kind.mime,
        sizeBytes: buf.length,
        loggedBy: loggedByFor(viewer),
      },
    });
  } catch (e) {
    await removeFile(key);
    throw e;
  }
}

export const listAudio = (childId: string) =>
  db.audioKeepsake.findMany({ where: { childId }, orderBy: { recordedAt: "desc" }, omit: { storageKey: true } });

export async function updateAudio(childId: string, id: string, v: z.output<typeof audioPatchSchema>) {
  const r = await db.audioKeepsake.updateMany({ where: { id, childId }, data: v });
  return r.count ? db.audioKeepsake.findUnique({ where: { id }, omit: { storageKey: true } }) : null;
}

export async function deleteAudio(childId: string, id: string) {
  const row = await db.audioKeepsake.findFirst({ where: { id, childId }, select: { storageKey: true } });
  if (!row) return false;
  await db.audioKeepsake.delete({ where: { id } });
  await removeFile(row.storageKey);
  return true;
}

// ───────────── Letters ─────────────

/** Sealed and its day hasn't come: the body stays on the server unless a parent peeks. */
export const isLocked = (l: { isSealed: boolean; unlockDate: Date | null }, now = new Date()) =>
  l.isSealed && l.unlockDate != null && l.unlockDate.getTime() > now.getTime();

export async function listLetters(childId: string) {
  const rows = await db.timeCapsuleLetter.findMany({ where: { childId }, orderBy: { writtenAt: "desc" } });
  const now = new Date();
  return rows.map((l) => {
    const locked = isLocked(l, now);
    return { ...l, locked, body: locked ? null : l.body };
  });
}

export function createLetter(childId: string, viewer: Viewer, v: z.output<typeof letterSchema>) {
  return db.timeCapsuleLetter.create({
    data: {
      childId,
      title: v.title,
      body: v.body,
      writtenAt: new Date(),
      author: loggedByFor(viewer),
      isSealed: v.seal,
      unlockDate: v.seal ? (v.unlockDate ?? null) : null,
    },
  });
}

/** The full letter, sealed or not: a parent chose to peek. */
export const readLetter = (childId: string, id: string) => db.timeCapsuleLetter.findFirst({ where: { id, childId } });

/** Only the parent who wrote a letter may change or delete it. */
export async function updateLetter(childId: string, viewer: Viewer, id: string, v: z.output<typeof letterSchema>) {
  const r = await db.timeCapsuleLetter.updateMany({
    where: { id, childId, author: loggedByFor(viewer) },
    data: { title: v.title, body: v.body, isSealed: v.seal, unlockDate: v.seal ? (v.unlockDate ?? null) : null },
  });
  return r.count > 0;
}

export async function deleteLetter(childId: string, viewer: Viewer, id: string) {
  const r = await db.timeCapsuleLetter.deleteMany({ where: { id, childId, author: loggedByFor(viewer) } });
  return r.count > 0;
}
