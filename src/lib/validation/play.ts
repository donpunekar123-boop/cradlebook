import { z } from "zod";

import { PILLARS } from "@/data/dev-sources";
import { MILESTONE_BY_CODE } from "@/data/milestones";
import { ACTIVITY_BY_ID } from "@/data/play-activities";

export const ENJOYMENTS = ["LOVED", "CURIOUS", "NEUTRAL", "TIRED"] as const;
export const MILESTONE_STATES = ["NOT_YET", "EMERGING", "OBSERVED"] as const;
export const TOY_STATUSES = ["ON_SHELF", "STORED", "OUTGROWN"] as const;

const optText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null)), z.string().trim().max(max).nullable());

/** "2026-03-14" → that calendar day at 00:00 UTC; not in the future. */
const pastDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
  .transform((d) => new Date(`${d}T00:00:00Z`))
  .refine((d) => d.getTime() <= Date.now() + 86_400_000, "That date is in the future");

const id = z.string().trim().min(1).max(40);

export const playLogSchema = z.object({
  activityId: z.string().refine((a) => ACTIVITY_BY_ID.has(a), "Unknown activity"),
  enjoyment: z.enum(ENJOYMENTS),
  whatLitHerUp: optText(280).optional(),
  everydayCue: optText(140).optional(),
  playedAt: z.iso
    .datetime({ offset: true })
    .transform((s) => new Date(s))
    .refine((d) => d.getTime() <= Date.now() + 5 * 60_000, "That time is in the future")
    .optional(),
});

export const milestoneSchema = z
  .object({
    milestoneCode: z.string().refine((c) => MILESTONE_BY_CODE.has(c), "Unknown milestone"),
    status: z.enum(MILESTONE_STATES),
    observedDate: pastDay.nullable().optional(),
    linkedPhotoId: id.nullable().optional(),
    linkedAudioId: id.nullable().optional(),
    notes: optText(500).optional(),
  })
  .transform((v) => ({ ...v, observedDate: v.status === "OBSERVED" ? (v.observedDate ?? undefined) : null }));

export const toySchema = z.object({
  name: z.string().trim().min(1, "Name the toy").max(80),
  brandOrSource: optText(60).optional(),
  pillar: z.enum(PILLARS),
  ageRangeMonths: z.string().trim().min(1, "Add an age range").max(20),
  status: z.enum(TOY_STATUSES).default("STORED"),
  notes: optText(300).optional(),
});

export const toyPatchSchema = toySchema.partial();

export const rotateSchema = z.object({
  out: z.array(id).max(50).default([]),
  in: z.array(id).max(50).default([]),
});

export type PlayLogInput = z.input<typeof playLogSchema>;
export type MilestoneInput = z.input<typeof milestoneSchema>;
export type ToyInput = z.input<typeof toySchema>;
export type ToyPatchInput = z.input<typeof toyPatchSchema>;
export type RotateInput = z.input<typeof rotateSchema>;
