import { z } from "zod";

import { PRONOUN_KEYS } from "@/lib/pronouns";

const optionalNumber = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v == null ? undefined : Number(String(v).replace(",", "."))),
    z.number().min(min).max(max).optional(),
  );

const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());

export const BLOOD_GROUPS = ["A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG", "O_POS", "O_NEG", "UNKNOWN"] as const;
export const SCHEDULES = ["WHO", "IAP", "CDC"] as const;

export const bloodGroupLabel = (g: string) =>
  g === "UNKNOWN" ? "Not sure yet" : g.replace("_POS", "+").replace("_NEG", "−");

export const childSchema = z.object({
  name: z.string().trim().min(1, "Please enter a name").max(80),
  sex: z.enum(["FEMALE", "MALE"], { error: "Choose girl or boy, for the growth charts" }),
  pronouns: z.enum(PRONOUN_KEYS, { error: "Choose how the app refers to your child" }),
  nickname: optionalText(40),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a date of birth")
    .refine((d) => new Date(`${d}T00:00:00Z`) <= new Date(), "Date of birth can’t be in the future"),
  timeOfBirth: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().regex(/^\d{2}:\d{2}$/).optional(),
  ),
  birthWeightKg: optionalNumber(0.3, 7),
  birthLengthCm: optionalNumber(25, 65),
  birthHeadCm: optionalNumber(20, 45),
  bloodGroup: z.enum(BLOOD_GROUPS).default("UNKNOWN"),
  vaccineSchedule: z.enum(SCHEDULES).default("WHO"),
  pediatricianName: optionalText(120),
  pediatricianPhone: optionalText(40),
});

export type ChildInput = z.infer<typeof childSchema>;
