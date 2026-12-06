import { z } from "zod";

const num = (min: number, max: number, msg: string) =>
  z.preprocess(
    (v) => (v === "" || v == null ? undefined : Number(String(v).replace(",", "."))),
    z.number({ error: msg }).min(min, msg).max(max, msg).optional(),
  );
const text = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
  .refine((d) => new Date(`${d}T00:00:00Z`) <= new Date(), "That date is in the future");

export const measurementSchema = z
  .object({
    measuredAt: day,
    weightKg: num(0.3, 60, "Check the weight"),
    heightCm: num(25, 160, "Check the length"),
    headCm: num(20, 60, "Check the head measurement"),
    notes: text(500),
  })
  .refine((v) => v.weightKg ?? v.heightCm ?? v.headCm, {
    message: "Add at least one measurement",
    path: ["weightKg"],
  });

export const HEALTH_KINDS = ["NOTE", "TEMPERATURE", "SYMPTOM", "DOCTOR_VISIT", "MEDICATION"] as const;

export const healthNoteSchema = z
  .object({
    type: z.enum(HEALTH_KINDS),
    occurredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a date and time"),
    title: text(120),
    temperatureC: num(34, 43, "Temperature should be between 34 and 43 °C"),
    description: text(2000),
    medicationName: text(120),
    dosage: text(60),
    frequency: text(80),
    doctorName: text(120),
    clinicName: text(120),
    diagnosis: text(200),
  })
  .refine((v) => v.type !== "MEDICATION" || v.medicationName, { message: "Which medicine?", path: ["medicationName"] })
  .refine((v) => v.type !== "TEMPERATURE" || v.temperatureC !== undefined, {
    message: "Enter the temperature",
    path: ["temperatureC"],
  })
  .refine((v) => v.type === "TEMPERATURE" || v.type === "MEDICATION" || v.title, {
    message: "Give it a short title",
    path: ["title"],
  });

export const milestoneSchema = z.object({
  title: z.string().trim().min(1, "What happened?").max(120),
  achievedAt: day,
  description: text(2000),
});

/**
 * Imperial form fields (lb + oz, inches) converted to the metric fields the
 * schema validates. Blank stays blank; anything unparseable is passed through
 * as-is so the schema reports it.
 */
export function imperialToMetric(input: Record<string, FormDataEntryValue>): Record<string, unknown> {
  const n = (k: string) => {
    const v = String(input[k] ?? "").trim().replace(",", ".");
    return v === "" ? undefined : Number(v);
  };
  const out: Record<string, unknown> = { ...input };
  const lb = n("weightLb");
  const oz = n("weightOz");
  out.weightKg = lb === undefined && oz === undefined ? "" : ((lb ?? 0) + (oz ?? 0) / 16) * 0.45359237;
  const len = n("heightIn");
  out.heightCm = len === undefined ? "" : len * 2.54;
  const head = n("headIn");
  out.headCm = head === undefined ? "" : head * 2.54;
  return out;
}
