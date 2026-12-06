import { z } from "zod";

import { TOOTH_BY_CODE } from "@/data/teeth";

export const TOOTH_STATUSES = ["NOT_ERUPTED", "TEETHING", "ERUPTED"] as const;
export const AUDIO_CATEGORIES = ["LAUGH", "COO", "FIRST_WORD", "LULLABY", "OTHER"] as const;

const optText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null)),
    z.string().trim().max(max).nullable(),
  );

/** "2026-03-14" → that calendar day at 00:00 UTC; not in the future. */
const pastDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
  .transform((d) => new Date(`${d}T00:00:00Z`))
  .refine((d) => d.getTime() <= Date.now() + 86_400_000, "That date is in the future");

const futureDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
  .transform((d) => new Date(`${d}T00:00:00Z`))
  .refine((d) => d.getTime() > Date.now(), "Choose a date in the future")
  .refine((d) => d.getUTCFullYear() < 2200, "Check the year");

export const toothSchema = z
  .object({
    toothCode: z.string().refine((c) => TOOTH_BY_CODE.has(c), "Unknown tooth"),
    status: z.enum(TOOTH_STATUSES),
    eruptedDate: pastDay.nullable().optional(),
    symptoms: optText(500).optional(),
    remedyNotes: optText(500).optional(),
  })
  .transform((v) => ({ ...v, eruptedDate: v.status === "ERUPTED" ? (v.eruptedDate ?? null) : null }));

export const audioMetaSchema = z.object({
  title: z.string().trim().min(1, "Give it a title").max(80),
  category: z.enum(AUDIO_CATEGORIES).default("OTHER"),
  notes: optText(500).optional(),
  recordedAt: z.iso
    .datetime({ offset: true })
    .transform((s) => new Date(s))
    .refine((d) => d.getTime() <= Date.now() + 5 * 60_000, "That time is in the future"),
  durationSeconds: z.coerce.number().int().min(1, "That recording is empty").max(30 * 60, "Keep recordings under 30 minutes"),
});

export const audioPatchSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  category: z.enum(AUDIO_CATEGORIES).optional(),
  notes: optText(500).optional(),
});

export const letterSchema = z
  .object({
    title: z.string().trim().min(1, "Give it a title").max(120),
    body: z.string().trim().min(1, "Write a few words").max(20_000),
    seal: z.boolean().default(false),
    unlockDate: futureDay.nullable().optional(),
  })
  .refine((v) => !v.seal || v.unlockDate, { message: "Choose when it opens", path: ["unlockDate"] });

export type ToothInput = z.input<typeof toothSchema>;
export type LetterInput = z.input<typeof letterSchema>;
