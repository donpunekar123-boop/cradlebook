import "server-only";

import type { z } from "zod";

import { MILESTONE_BY_CODE } from "@/data/milestones";
import { db } from "@/lib/db";
import { loggedByFor } from "@/lib/feeding";
import type { Viewer } from "@/lib/session";
import type { milestoneSchema, playLogSchema, rotateSchema, toyPatchSchema, toySchema } from "@/lib/validation/play";

/**
 * Play sessions, milestone progress and the toy shelf. Shared by the server
 * actions and the /api/play routes; callers authenticate first. Attribution
 * always comes from the signed-in parent, never from the client.
 */

const DAY = 86_400_000;

// ───────────── Play sessions ─────────────

export const listPlaySessions = (childId: string, take = 200) =>
  db.playSessionLog.findMany({ where: { childId }, orderBy: { playedAt: "desc" }, take: Math.min(take, 1000) });

export function logPlay(childId: string, viewer: Viewer, v: z.output<typeof playLogSchema>) {
  return db.playSessionLog.create({
    data: {
      childId,
      activityId: v.activityId,
      playedAt: v.playedAt ?? new Date(),
      enjoyment: v.enjoyment,
      whatLitHerUp: v.whatLitHerUp ?? null,
      everydayCue: v.everydayCue ?? null,
      loggedBy: loggedByFor(viewer),
    },
  });
}

export async function deletePlay(childId: string, id: string) {
  const r = await db.playSessionLog.deleteMany({ where: { id, childId } });
  return r.count > 0;
}

/** Ids played in the last `days` days, so "today's ideas" lean towards new ones. */
export async function recentlyPlayedIds(childId: string, days = 3) {
  const rows = await db.playSessionLog.findMany({
    where: { childId, playedAt: { gte: new Date(Date.now() - days * DAY) } },
    select: { activityId: true },
  });
  return [...new Set(rows.map((r) => r.activityId))];
}

// ───────────── Milestones ─────────────

export const listMilestoneProgress = (childId: string) =>
  db.milestoneProgress.findMany({
    where: { childId },
    include: {
      linkedPhoto: { select: { id: true } },
      linkedAudio: { select: { id: true, title: true, durationSeconds: true } },
    },
  });

export class LinkError extends Error {}

export async function saveMilestone(childId: string, viewer: Viewer, v: z.output<typeof milestoneSchema>) {
  const def = MILESTONE_BY_CODE.get(v.milestoneCode)!;
  // A linked photo or recording must be one of hers.
  if (v.linkedPhotoId) {
    const ok = await db.mediaItem.count({ where: { id: v.linkedPhotoId, childId, kind: "PHOTO" } });
    if (!ok) throw new LinkError("That photo isn't in the gallery");
  }
  if (v.linkedAudioId) {
    const ok = await db.audioKeepsake.count({ where: { id: v.linkedAudioId, childId } });
    if (!ok) throw new LinkError("That recording isn't in the keepsakes");
  }
  const existing = await db.milestoneProgress.findUnique({
    where: { childId_milestoneCode: { childId, milestoneCode: v.milestoneCode } },
  });
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  const observedDate =
    v.status === "OBSERVED" ? (v.observedDate ?? existing?.observedDate ?? today) : null;
  const data = {
    pillar: def.pillar,
    status: v.status,
    observedDate,
    linkedPhotoId: v.linkedPhotoId === undefined ? existing?.linkedPhotoId : v.linkedPhotoId,
    linkedAudioId: v.linkedAudioId === undefined ? existing?.linkedAudioId : v.linkedAudioId,
    notes: v.notes === undefined ? existing?.notes : v.notes,
    loggedBy: loggedByFor(viewer),
  };
  return db.milestoneProgress.upsert({
    where: { childId_milestoneCode: { childId, milestoneCode: v.milestoneCode } },
    create: { childId, milestoneCode: v.milestoneCode, ...data },
    update: data,
  });
}

// ───────────── Toy shelf ─────────────

/** Montessori-style guidance: a handful of toys out at once, rotated every couple of weeks. */
export const SHELF_TARGET = 6;
export const ROTATE_AFTER_DAYS = 14;

export const listToys = (childId: string) =>
  db.toyItem.findMany({ where: { childId }, orderBy: [{ status: "asc" }, { lastRotatedAt: "asc" }, { createdAt: "asc" }] });

export function createToy(childId: string, v: z.output<typeof toySchema>) {
  return db.toyItem.create({
    data: {
      childId,
      name: v.name,
      brandOrSource: v.brandOrSource ?? null,
      pillar: v.pillar,
      ageRangeMonths: v.ageRangeMonths,
      status: v.status,
      notes: v.notes ?? null,
      lastRotatedAt: v.status === "ON_SHELF" ? new Date() : null,
    },
  });
}

export async function updateToy(childId: string, id: string, v: z.output<typeof toyPatchSchema>) {
  const found = await db.toyItem.findFirst({ where: { id, childId } });
  if (!found) return null;
  const moved = v.status && v.status !== found.status;
  return db.toyItem.update({ where: { id }, data: { ...v, ...(moved ? { lastRotatedAt: new Date() } : {}) } });
}

export async function deleteToy(childId: string, id: string) {
  const r = await db.toyItem.deleteMany({ where: { id, childId } });
  return r.count > 0;
}

/** Swap toys between shelf and storage in one go. */
export async function rotateToys(childId: string, v: z.output<typeof rotateSchema>) {
  const now = new Date();
  await db.$transaction([
    db.toyItem.updateMany({ where: { childId, id: { in: v.out }, status: "ON_SHELF" }, data: { status: "STORED", lastRotatedAt: now } }),
    db.toyItem.updateMany({ where: { childId, id: { in: v.in }, status: "STORED" }, data: { status: "ON_SHELF", lastRotatedAt: now } }),
  ]);
  return listToys(childId);
}
