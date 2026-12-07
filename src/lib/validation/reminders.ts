import { z } from "zod";

import { isValidTimeZone } from "@/lib/zoned-time";

export const REMINDER_CATEGORIES = ["FEEDING", "PLAY", "VACCINE", "MEDICINE", "TOY_ROTATION", "KEEPSAKE", "CUSTOM"] as const;
export const SCHEDULE_TYPES = ["ONCE", "DAILY", "WEEKLY", "MONTHLY", "INTERVAL_DAYS", "FEED_GAP_HOURS"] as const;

const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time");
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const optText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null)), z.string().trim().max(max).nullable());

const base = {
  title: z.string().trim().min(1, "Give it a title").max(60),
  note: optText(140).optional(),
  category: z.enum(REMINDER_CATEGORIES).default("CUSTOM"),
  scheduleType: z.enum(SCHEDULE_TYPES),
  timeOfDay: hm.nullable().optional(),
  intervalValue: z.coerce.number().int().min(1).max(365).nullable().optional(),
  /** First day, for ONCE, WEEKLY and INTERVAL_DAYS. */
  startDate: day.nullable().optional(),
  enabled: z.boolean().default(true),
  notifyMom: z.boolean().default(true),
  notifyDad: z.boolean().default(true),
};

const checks = (v: {
  scheduleType?: (typeof SCHEDULE_TYPES)[number];
  timeOfDay?: string | null;
  intervalValue?: number | null;
  startDate?: string | null;
  notifyMom?: boolean;
  notifyDad?: boolean;
}, ctx: z.RefinementCtx) => {
  const t = v.scheduleType;
  if (t && t !== "FEED_GAP_HOURS" && v.timeOfDay === null) ctx.addIssue({ code: "custom", path: ["timeOfDay"], message: "Pick a time" });
  if ((t === "INTERVAL_DAYS" || t === "FEED_GAP_HOURS") && v.intervalValue == null)
    ctx.addIssue({ code: "custom", path: ["intervalValue"], message: t === "FEED_GAP_HOURS" ? "Choose how many hours" : "Choose how many days" });
  if (t === "FEED_GAP_HOURS" && v.intervalValue != null && v.intervalValue > 12)
    ctx.addIssue({ code: "custom", path: ["intervalValue"], message: "Keep the gap at 12 hours or less" });
  if (t === "ONCE" && !v.startDate) ctx.addIssue({ code: "custom", path: ["startDate"], message: "Pick a date" });
  if (v.notifyMom === false && v.notifyDad === false) ctx.addIssue({ code: "custom", path: ["notifyMom"], message: "Choose who to remind" });
};

export const reminderSchema = z.object(base).superRefine(checks);
export const reminderPatchSchema = z
  .object({ ...base, category: z.enum(REMINDER_CATEGORIES).optional(), scheduleType: z.enum(SCHEDULE_TYPES).optional(), enabled: z.boolean().optional(), notifyMom: z.boolean().optional(), notifyDad: z.boolean().optional() })
  .partial()
  .superRefine(checks);

export const preferenceSchema = z
  .object({
    pushEnabled: z.boolean(),
    quietHoursStart: hm,
    quietHoursEnd: hm,
    vaccineLeadDays: z.coerce.number().int().min(0).max(14),
    timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
  })
  .partial();

export const subscriptionSchema = z.object({
  endpoint: z.url().max(2000).refine((u) => u.startsWith("https://"), "Push endpoints are https"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
  deviceLabel: optText(60).optional(),
});

export const unsubscribeSchema = z.object({ endpoint: z.string().min(1).max(2000) });

export const notificationActionSchema = z.object({ action: z.enum(["read", "done", "snooze"]), minutes: z.coerce.number().int().min(5).max(24 * 60).optional() });

export type ReminderInput = z.input<typeof reminderSchema>;
export type ReminderPatchInput = z.input<typeof reminderPatchSchema>;
export type PreferenceInput = z.input<typeof preferenceSchema>;
