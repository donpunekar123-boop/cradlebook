"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/lib/db";
import { getChild, requireViewer } from "@/lib/session";
import { syncVaccineSchedule } from "@/lib/vaccine-sync";
import { childSchema } from "@/lib/validation/child";

export type SaveChildState = { errors?: Record<string, string[]>; message?: string };

export async function saveChild(_prev: SaveChildState, formData: FormData): Promise<SaveChildState> {
  await requireViewer();

  const parsed = childSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, message: "A few details need another look." };
  }
  const { dateOfBirth, ...rest } = parsed.data;
  const data = {
    ...rest,
    dateOfBirth: new Date(`${dateOfBirth}T00:00:00Z`),
    nickname: rest.nickname ?? null,
    timeOfBirth: rest.timeOfBirth ?? null,
    birthWeightKg: rest.birthWeightKg ?? null,
    birthLengthCm: rest.birthLengthCm ?? null,
    birthHeadCm: rest.birthHeadCm ?? null,
    pediatricianName: rest.pediatricianName ?? null,
    pediatricianPhone: rest.pediatricianPhone ?? null,
  };

  const existing = await getChild();
  const child = existing
    ? await db.childProfile.update({ where: { id: existing.id }, data })
    : await db.childProfile.create({ data });
  // Lay out the vaccine doses from the date of birth and chosen schedule.
  await syncVaccineSchedule(child);

  redirect("/");
}
