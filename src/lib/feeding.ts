import "server-only";

import type { z } from "zod";

import type { Parent } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { Viewer } from "@/lib/session";
import type {
  milkFeedPatchSchema,
  milkFeedSchema,
  readinessSchema,
  solidMealPatchSchema,
  solidMealSchema,
} from "@/lib/validation/feeding";

/**
 * Feeding records. Shared by the server actions (the app's own UI) and the
 * REST route handlers under /api/feeding. Callers authenticate first; every
 * function here is scoped to the one child and never trusts the client for
 * who logged an entry.
 */

export const loggedByFor = (viewer: Pick<Viewer, "role">): Parent => (viewer.role === "mother" ? "MOM" : "DAD");

const DAY = 86_400_000;

// ───────────── Milk ─────────────

export function createMilkFeed(childId: string, viewer: Viewer, v: z.output<typeof milkFeedSchema>) {
  const breast = v.type.startsWith("BREAST_");
  return db.milkFeed.create({
    data: {
      childId,
      timestamp: v.timestamp,
      type: v.type,
      // Direct nursing has no volume; bottles have no nursing duration unless given.
      amountMl: breast ? null : (v.amountMl ?? null),
      durationMinutes: v.durationMinutes ?? null,
      notes: v.notes ?? null,
      loggedBy: loggedByFor(viewer),
    },
  });
}

export function listMilkFeeds(childId: string, opts: { from?: Date; to?: Date; take?: number } = {}) {
  return db.milkFeed.findMany({
    where: { childId, timestamp: { gte: opts.from, lte: opts.to } },
    orderBy: { timestamp: "desc" },
    take: Math.min(opts.take ?? 500, 2000),
  });
}

/** Everything the Milk tab and the home card need: the last 8 days, newest first. */
export const recentMilkFeeds = (childId: string) =>
  listMilkFeeds(childId, { from: new Date(Date.now() - 8 * DAY) });

export const lastMilkFeed = (childId: string) =>
  db.milkFeed.findFirst({ where: { childId }, orderBy: { timestamp: "desc" } });

/** Home card: the last two days (covers "today" in any time zone), or at least the last feed. */
export async function homeMilkFeeds(childId: string) {
  const rows = await listMilkFeeds(childId, { from: new Date(Date.now() - 2 * DAY), take: 60 });
  if (rows.length) return rows;
  const last = await lastMilkFeed(childId);
  return last ? [last] : [];
}

/** The last one-sided nursing feed, for "Last side: Left". */
export async function lastBreastSide(childId: string): Promise<{ side: "LEFT" | "RIGHT"; at: string } | null> {
  const f = await db.milkFeed.findFirst({
    where: { childId, type: { in: ["BREAST_LEFT", "BREAST_RIGHT"] } },
    orderBy: { timestamp: "desc" },
    select: { type: true, timestamp: true },
  });
  return f ? { side: f.type === "BREAST_LEFT" ? "LEFT" : "RIGHT", at: f.timestamp.toISOString() } : null;
}

export async function updateMilkFeed(childId: string, id: string, v: z.output<typeof milkFeedPatchSchema>) {
  const found = await db.milkFeed.findFirst({ where: { id, childId } });
  if (!found) return null;
  const type = v.type ?? found.type;
  return db.milkFeed.update({
    where: { id },
    data: {
      timestamp: v.timestamp,
      type: v.type,
      amountMl: type.startsWith("BREAST_") ? null : v.amountMl,
      durationMinutes: v.durationMinutes,
      notes: v.notes,
    },
  });
}

export async function deleteMilkFeed(childId: string, id: string) {
  const r = await db.milkFeed.deleteMany({ where: { id, childId } });
  return r.count > 0;
}

// ───────────── Solids ─────────────

const sameFood = (childId: string, foodName: string) => ({
  childId,
  foodName: { equals: foodName.trim(), mode: "insensitive" as const },
});

/** The earliest log of a food is its first time; keep that true after edits and deletes. */
async function refreshFirstTime(childId: string, foodName: string) {
  const first = await db.solidMeal.findFirst({
    where: sameFood(childId, foodName),
    orderBy: [{ timestamp: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  if (!first) return;
  await db.$transaction([
    db.solidMeal.updateMany({ where: { ...sameFood(childId, foodName), id: { not: first.id } }, data: { isFirstTime: false } }),
    db.solidMeal.update({ where: { id: first.id }, data: { isFirstTime: true } }),
  ]);
}

export async function createSolidMeal(childId: string, viewer: Viewer, v: z.output<typeof solidMealSchema>) {
  const meal = await db.solidMeal.create({
    data: {
      childId,
      timestamp: v.timestamp,
      mealType: v.mealType,
      foodName: v.foodName,
      foodCategory: v.foodCategory,
      prepStyle: v.prepStyle,
      amountOffered: v.amountOffered ?? null,
      amountEaten: v.amountEaten,
      enjoyment: v.enjoyment,
      allergenTag: v.allergenTag ?? null,
      reaction: v.reaction,
      reactionNotes: v.reaction === "NONE" ? null : (v.reactionNotes ?? null),
      notes: v.notes ?? null,
      loggedBy: loggedByFor(viewer),
    },
  });
  await refreshFirstTime(childId, meal.foodName);
  return db.solidMeal.findUniqueOrThrow({ where: { id: meal.id } });
}

export function listSolidMeals(childId: string, opts: { from?: Date; to?: Date; take?: number } = {}) {
  return db.solidMeal.findMany({
    where: { childId, timestamp: { gte: opts.from, lte: opts.to } },
    orderBy: { timestamp: "desc" },
    take: Math.min(opts.take ?? 500, 5000),
  });
}

export async function updateSolidMeal(childId: string, id: string, v: z.output<typeof solidMealPatchSchema>) {
  const found = await db.solidMeal.findFirst({ where: { id, childId } });
  if (!found) return null;
  const reaction = v.reaction ?? found.reaction;
  await db.solidMeal.update({
    where: { id },
    data: { ...v, reactionNotes: reaction === "NONE" ? null : v.reactionNotes },
  });
  await refreshFirstTime(childId, found.foodName);
  if (v.foodName && v.foodName.toLowerCase() !== found.foodName.toLowerCase()) await refreshFirstTime(childId, v.foodName);
  return db.solidMeal.findUnique({ where: { id } });
}

export async function deleteSolidMeal(childId: string, id: string) {
  const found = await db.solidMeal.findFirst({ where: { id, childId }, select: { foodName: true } });
  if (!found) return false;
  await db.solidMeal.delete({ where: { id } });
  await refreshFirstTime(childId, found.foodName);
  return true;
}

// ───────────── Readiness ─────────────

export function listReadiness(childId: string) {
  return db.readinessCheck.findMany({ where: { childId }, orderBy: { sign: "asc" } });
}

export function setReadiness(childId: string, viewer: Viewer, v: z.output<typeof readinessSchema>) {
  const data = {
    checked: v.checked,
    checkedDate: v.checked ? new Date() : null,
    loggedBy: v.checked ? loggedByFor(viewer) : null,
  };
  return db.readinessCheck.upsert({
    where: { childId_sign: { childId, sign: v.sign } },
    create: { childId, sign: v.sign, ...data },
    update: data,
  });
}
