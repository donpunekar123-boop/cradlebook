"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { getChild, requireViewer } from "@/lib/session";
import { saveUploads, uploadsFrom } from "@/lib/uploads";
import { syncVaccineSchedule } from "@/lib/vaccine-sync";

export type DoseFormState = { ok?: boolean; errors?: Record<string, string[] | undefined>; message?: string };

const text = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());

const doseSchema = z.object({
  id: z.string().min(1),
  administeredAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date")
    .refine((d) => new Date(`${d}T00:00:00Z`) <= new Date(), "That date is in the future"),
  clinicName: text(120),
  batchNumber: text(60),
  notes: text(1000),
});

/** Every action re-checks the viewer and that the dose belongs to her. */
async function ownDose(id: string) {
  const [, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) throw new Error("No profile yet");
  const dose = await db.vaccineRecord.findFirst({ where: { id, childId: child.id }, select: { id: true } });
  if (!dose) throw new Error("Dose not found");
  return dose;
}

const done = () => revalidatePath("/", "layout");

export async function setUpSchedule() {
  const [, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) return;
  await syncVaccineSchedule(child);
  done();
}

export async function recordDose(_: DoseFormState, form: FormData): Promise<DoseFormState> {
  const parsed = doseSchema.safeParse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "files")));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const v = parsed.data;
  await ownDose(v.id);
  const { prepared, error } = await uploadsFrom(form);
  if (error) return { errors: { files: [error] } };
  await db.vaccineRecord.update({
    where: { id: v.id },
    data: {
      status: "COMPLETED",
      administeredAt: new Date(`${v.administeredAt}T00:00:00Z`),
      clinicName: v.clinicName ?? null,
      batchNumber: v.batchNumber ?? null,
      notes: v.notes ?? null,
    },
  });
  if (prepared.length) {
    const viewer = await requireViewer();
    const child = (await getChild())!;
    const saved = await saveUploads(prepared, { childId: child.id, authorId: viewer.id, link: { vaccineRecordId: v.id } });
    if (saved.error) {
      done();
      return { ok: true, message: `Saved. ${saved.error}` };
    }
  }
  done();
  return { ok: true, message: "Saved" };
}

export async function skipDose(id: string) {
  await ownDose(id);
  await db.vaccineRecord.update({ where: { id }, data: { status: "SKIPPED", administeredAt: null } });
  done();
}

export async function resetDose(id: string) {
  await ownDose(id);
  await db.vaccineRecord.update({ where: { id }, data: { status: "UPCOMING", administeredAt: null } });
  done();
}

/** "Given on time": marks a visit's open doses given on their due dates. */
export async function markVisitGiven(ids: string[]) {
  const [, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child || !Array.isArray(ids) || ids.length > 20) return;
  const doses = await db.vaccineRecord.findMany({
    where: { id: { in: ids }, childId: child.id, status: "UPCOMING", dueDate: { lte: new Date() } },
    select: { id: true, dueDate: true },
  });
  await db.$transaction(
    doses.map((d) => db.vaccineRecord.update({ where: { id: d.id }, data: { status: "COMPLETED", administeredAt: d.dueDate } })),
  );
  done();
}
