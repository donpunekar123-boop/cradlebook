"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { getChild, requireViewer } from "@/lib/session";
import { saveUploads, uploadsFrom } from "@/lib/uploads";
import { healthNoteSchema, imperialToMetric, measurementSchema, milestoneSchema } from "@/lib/validation/entries";

export type EntryState = { ok?: boolean; errors?: Record<string, string[] | undefined>; message?: string };

const utcDay = (d: string) => new Date(`${d}T00:00:00Z`);

async function context() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) throw new Error("No profile yet");
  return { viewer, child };
}

function invalid(error: z.ZodError): EntryState {
  return { errors: z.flattenError(error).fieldErrors };
}

export async function addMeasurement(_: EntryState, form: FormData): Promise<EntryState> {
  const { child } = await context();
  const raw = Object.fromEntries(form);
  const parsed = measurementSchema.safeParse(raw.units === "IMPERIAL" ? imperialToMetric(raw) : raw);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const round = (x: number | undefined, dp: number) => (x === undefined ? null : Number(x.toFixed(dp)));
  await db.growthRecord.create({
    data: {
      childId: child.id,
      measuredAt: utcDay(v.measuredAt),
      weightKg: round(v.weightKg, 3),
      heightCm: round(v.heightCm, 1),
      headCm: round(v.headCm, 1),
      notes: v.notes ?? null,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Measurement saved" };
}

export async function addHealthNote(_: EntryState, form: FormData): Promise<EntryState> {
  const { viewer, child } = await context();
  const parsed = healthNoteSchema.safeParse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "files")));
  if (!parsed.success) return invalid(parsed.error);
  const { prepared: files, error } = await uploadsFrom(form);
  if (error) return { errors: { files: [error] } };
  const v = parsed.data;
  // The form sends local wall-clock time plus the browser's UTC offset in minutes.
  const offset = Number(form.get("tzOffset") ?? 0) || 0;
  const occurredAt = new Date(new Date(`${v.occurredAt}:00Z`).getTime() + offset * 60_000);
  const isMed = v.type === "MEDICATION";
  const isVisit = v.type === "DOCTOR_VISIT";
  const log = await db.healthLog.create({
    data: {
      childId: child.id,
      authorId: viewer.id,
      type: v.type,
      occurredAt,
      title: v.title ?? (isMed ? v.medicationName! : `${v.temperatureC!.toFixed(1)} °C`),
      temperatureC: v.type === "TEMPERATURE" ? (v.temperatureC ?? null) : null,
      description: v.description ?? null,
      medicationName: isMed ? (v.medicationName ?? null) : null,
      dosage: isMed ? (v.dosage ?? null) : null,
      frequency: isMed ? (v.frequency ?? null) : null,
      startDate: isMed ? new Date(occurredAt.toISOString().slice(0, 10) + "T00:00:00Z") : null,
      doctorName: isVisit ? (v.doctorName ?? null) : null,
      clinicName: isVisit ? (v.clinicName ?? null) : null,
      diagnosis: isVisit ? (v.diagnosis ?? null) : null,
    },
  });
  if (files.length) {
    const saved = await saveUploads(files, { childId: child.id, authorId: viewer.id, link: { healthLogId: log.id } });
    if (saved.error) {
      // The note itself is kept; tell them the file didn't make it.
      revalidatePath("/", "layout");
      return { ok: true, message: `Saved. ${saved.error}` };
    }
  }
  revalidatePath("/", "layout");
  return { ok: true, message: files.length ? `Saved with ${files.length} ${files.length === 1 ? "file" : "files"}` : "Health note saved" };
}

export async function addMilestone(_: EntryState, form: FormData): Promise<EntryState> {
  const { viewer, child } = await context();
  const parsed = milestoneSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  await db.milestone.create({
    data: {
      childId: child.id,
      authorId: viewer.id,
      title: v.title,
      achievedAt: utcDay(v.achievedAt),
      description: v.description ?? null,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Milestone saved" };
}
