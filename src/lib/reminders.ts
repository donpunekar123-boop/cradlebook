import "server-only";

import type { z } from "zod";

import type { Parent, Prisma, Reminder } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { reminderPatchSchema, reminderSchema } from "@/lib/validation/reminders";
import { localParts, nextOccurrence, parseHm, zonedToUtc, type Schedule } from "@/lib/zoned-time";

/**
 * Reminders shared by Mom and Dad: six built-ins (created once, editable) and
 * any number of custom ones. The dispatcher in lib/notifications.ts fires them.
 */

/** The family's time zone until a parent picks one in Settings → Notifications. */
export const DEFAULT_TZ = validZone(process.env.DEFAULT_TIME_ZONE) ?? "UTC";

function validZone(tz: string | undefined) {
  if (!tz?.trim()) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz.trim() });
    return tz.trim();
  } catch {
    return null;
  }
}

type Builtin = Pick<Reminder, "title" | "category" | "scheduleType" | "timeOfDay" | "intervalValue" | "enabled"> & { note: string | null };

/** Medicines and the feed-gap alert start switched off: they are a family's own call. */
export const BUILTINS: Record<string, Builtin> = {
  PLAY_NUDGE: { title: "Daily 5-minute play", note: "Five minutes, phone down. Today's ideas are ready.", category: "PLAY", scheduleType: "DAILY", timeOfDay: "17:00", intervalValue: null, enabled: true },
  VITAMIN_D: { title: "Vitamin D drops", note: "The daily supplement, as your doctor advised.", category: "MEDICINE", scheduleType: "DAILY", timeOfDay: "09:00", intervalValue: null, enabled: false },
  FEED_GAP: { title: "Milk feed gap", note: null, category: "FEEDING", scheduleType: "FEED_GAP_HOURS", timeOfDay: null, intervalValue: 3, enabled: false },
  VACCINES: { title: "Vaccine alerts", note: null, category: "VACCINE", scheduleType: "DAILY", timeOfDay: "08:00", intervalValue: null, enabled: true },
  TOY_ROTATION: { title: "Rotate the toy shelf", note: "Some toys have been out two weeks. Time for a swap.", category: "TOY_ROTATION", scheduleType: "INTERVAL_DAYS", timeOfDay: "10:00", intervalValue: 14, enabled: true },
  MONTHLY_KEEPSAKE: { title: "Monthly birthday keepsake", note: null, category: "KEEPSAKE", scheduleType: "MONTHLY", timeOfDay: "09:30", intervalValue: null, enabled: true },
};

export const ACTION_URL: Record<Reminder["category"], string> = {
  FEEDING: "/feeding",
  PLAY: "/play",
  VACCINE: "/vaccines",
  MEDICINE: "/health",
  TOY_ROTATION: "/play?tab=shelf",
  KEEPSAKE: "/keepsakes?tab=letters",
  CUSTOM: "/",
};

export const birthDayOf = (dob: Date) => dob.getUTCDate();

/** A parent's time zone, else the other parent's, else DEFAULT_TIME_ZONE (UTC if unset). */
export async function familyTimeZone() {
  const pref = await db.notificationPreference.findFirst({ orderBy: { updatedAt: "desc" }, select: { timezone: true } });
  return pref?.timezone ?? DEFAULT_TZ;
}

const sched = (r: Pick<Reminder, "scheduleType" | "timeOfDay" | "intervalValue" | "timezone" | "nextTriggerAt">): Schedule => r;

/** Creates any built-in reminder that doesn't exist yet. Safe to call often. */
export async function ensureBuiltins(childId: string, dob: Date) {
  const have = await db.reminder.findMany({ where: { childId, systemKey: { not: null } }, select: { systemKey: true } });
  const missing = Object.keys(BUILTINS).filter((k) => !have.some((h) => h.systemKey === k));
  if (!missing.length) return;
  const tz = await familyTimeZone();
  const now = new Date();
  const rows: Prisma.ReminderCreateManyInput[] = missing.map((key) => {
    const b = BUILTINS[key];
    const draft = { ...b, timezone: tz, nextTriggerAt: now };
    return {
      childId,
      systemKey: key,
      ...b,
      timezone: tz,
      nextTriggerAt: nextOccurrence(sched(draft), now, birthDayOf(dob)) ?? now,
    };
  });
  await db.reminder.createMany({ data: rows, skipDuplicates: true });
}

export const listReminders = (childId: string) =>
  db.reminder.findMany({ where: { childId }, orderBy: [{ systemKey: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }] });

/** The first slot for a schedule, from its start date (if any) and time. */
function firstSlot(
  v: { scheduleType: Reminder["scheduleType"]; timeOfDay?: string | null; intervalValue?: number | null; startDate?: string | null },
  tz: string,
  dob: Date,
  now = new Date(),
) {
  if (v.scheduleType === "FEED_GAP_HOURS") return now;
  const [hh, mm] = parseHm(v.timeOfDay) ?? [9, 0];
  const start = v.startDate ? (([y, m, d]) => ({ y, m, d }))(v.startDate.split("-").map(Number)) : localParts(now, tz);
  const anchor = zonedToUtc(start, hh, mm, tz);
  if (v.scheduleType === "ONCE") return anchor;
  const s: Schedule = { scheduleType: v.scheduleType, timeOfDay: v.timeOfDay ?? null, intervalValue: v.intervalValue ?? null, timezone: tz, nextTriggerAt: anchor };
  // A start date in the future is itself the first slot.
  if (anchor > now && (v.scheduleType === "WEEKLY" || v.scheduleType === "INTERVAL_DAYS")) return anchor;
  return nextOccurrence(s, now, birthDayOf(dob)) ?? anchor;
}

export async function createReminder(childId: string, dob: Date, tz: string, v: z.output<typeof reminderSchema>) {
  return db.reminder.create({
    data: {
      childId,
      title: v.title,
      note: v.note ?? null,
      category: v.category,
      scheduleType: v.scheduleType,
      timeOfDay: v.scheduleType === "FEED_GAP_HOURS" ? null : (v.timeOfDay ?? "09:00"),
      intervalValue: v.intervalValue ?? null,
      timezone: tz,
      nextTriggerAt: firstSlot(v, tz, dob),
      enabled: v.enabled,
      notifyMom: v.notifyMom,
      notifyDad: v.notifyDad,
    },
  });
}

export async function updateReminder(childId: string, dob: Date, id: string, v: z.output<typeof reminderPatchSchema>) {
  const found = await db.reminder.findFirst({ where: { id, childId } });
  if (!found) return null;
  // Built-ins keep their kind of schedule; only times, gaps and who gets them change.
  const scheduleType = found.systemKey ? found.scheduleType : (v.scheduleType ?? found.scheduleType);
  const category = found.systemKey ? found.category : (v.category ?? found.category);
  const timeOfDay = v.timeOfDay === undefined ? found.timeOfDay : v.timeOfDay;
  const intervalValue = v.intervalValue === undefined ? found.intervalValue : v.intervalValue;
  const reschedule =
    scheduleType !== found.scheduleType ||
    timeOfDay !== found.timeOfDay ||
    intervalValue !== found.intervalValue ||
    v.startDate !== undefined ||
    (v.enabled === true && !found.enabled);
  const startDate =
    v.startDate ??
    (scheduleType === "INTERVAL_DAYS" || scheduleType === "WEEKLY" || scheduleType === "ONCE"
      ? (() => {
          const p = localParts(found.nextTriggerAt, found.timezone);
          return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
        })()
      : null);
  return db.reminder.update({
    where: { id },
    data: {
      title: v.title,
      note: v.note,
      category,
      scheduleType,
      timeOfDay: scheduleType === "FEED_GAP_HOURS" ? null : timeOfDay,
      intervalValue,
      enabled: v.enabled,
      notifyMom: v.notifyMom,
      notifyDad: v.notifyDad,
      ...(reschedule ? { nextTriggerAt: firstSlot({ scheduleType, timeOfDay, intervalValue, startDate }, found.timezone, dob) } : {}),
    },
  });
}

/** Custom reminders can be deleted; built-ins are switched off instead. */
export async function deleteReminder(childId: string, id: string) {
  const r = await db.reminder.deleteMany({ where: { id, childId, systemKey: null } });
  return r.count > 0;
}

export const recipientsOf = (r: Pick<Reminder, "notifyMom" | "notifyDad">): Parent[] => [
  ...(r.notifyMom ? (["MOM"] as const) : []),
  ...(r.notifyDad ? (["DAD"] as const) : []),
];

/** Mark an upcoming occurrence done: skip it and move to the next one. */
export async function completeOccurrence(childId: string, dob: Date, id: string) {
  const r = await db.reminder.findFirst({ where: { id, childId } });
  if (!r) return null;
  if (r.scheduleType === "ONCE") return db.reminder.update({ where: { id }, data: { enabled: false } });
  if (r.scheduleType === "FEED_GAP_HOURS") return db.reminder.update({ where: { id }, data: { lastTriggeredAt: new Date() } });
  const after = new Date(Math.max(r.nextTriggerAt.getTime(), Date.now()));
  const next = nextOccurrence(sched(r), after, birthDayOf(dob));
  return db.reminder.update({ where: { id }, data: next ? { nextTriggerAt: next } : { enabled: false } });
}

/** Push this occurrence back by a few minutes. */
export async function snoozeOccurrence(childId: string, id: string, minutes = 30) {
  const r = await db.reminder.findFirst({ where: { id, childId } });
  if (!r) return null;
  const base = Math.max(r.nextTriggerAt.getTime(), Date.now());
  return db.reminder.update({ where: { id }, data: { nextTriggerAt: new Date(base + minutes * 60_000) } });
}
