import { z } from "zod";

const text = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());
const phone = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
  z
    .string()
    .trim()
    .max(32)
    .regex(/^\+?[0-9 ()./-]{5,}$/, "Check the phone number")
    .optional(),
);

export const emergencySchema = z.object({
  motherPhone: phone,
  fatherPhone: phone,
  pediatricianName: text(120),
  pediatricianPhone: phone,
  clinicName: text(120),
  clinicAddress: text(300),
  insuranceProvider: text(120),
  insuranceNumber: text(80),
  nationalId: text(80),
  emergencyNotes: text(2000),
});

export const SEVERITIES = ["MILD", "MODERATE", "SEVERE"] as const;
export const allergySchema = z.object({
  allergen: z.string().trim().min(1, "Allergic to what?").max(120),
  reaction: text(200),
  severity: z.enum(SEVERITIES),
});
