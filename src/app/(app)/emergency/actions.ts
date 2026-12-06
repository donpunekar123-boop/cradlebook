"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/lib/db";
import { getChild, requireViewer } from "@/lib/session";
import { allergySchema, emergencySchema } from "@/lib/validation/emergency";

export type FormState = { ok?: boolean; errors?: Record<string, string[] | undefined>; message?: string };

async function child() {
  await requireViewer();
  const c = await getChild();
  if (!c) throw new Error("No profile yet");
  return c;
}

export async function saveEmergency(_: FormState, form: FormData): Promise<FormState> {
  const c = await child();
  const parsed = emergencySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "A few details need another look." };
  const v = parsed.data;
  const data = Object.fromEntries(Object.keys(emergencySchema.shape).map((k) => [k, v[k as keyof typeof v] ?? null]));
  await db.childProfile.update({ where: { id: c.id }, data });
  revalidatePath("/", "layout");
  return { ok: true, message: "Emergency card saved" };
}

export async function addAllergy(_: FormState, form: FormData): Promise<FormState> {
  const c = await child();
  const parsed = allergySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const v = parsed.data;
  await db.allergy.create({ data: { childId: c.id, allergen: v.allergen, reaction: v.reaction ?? null, severity: v.severity } });
  revalidatePath("/", "layout");
  return { ok: true, message: `${v.allergen} added` };
}

export async function removeAllergy(id: string) {
  const c = await child();
  await db.allergy.deleteMany({ where: { id, childId: c.id } });
  revalidatePath("/", "layout");
}
