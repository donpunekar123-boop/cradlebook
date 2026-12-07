"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createToy, deletePlay, deleteToy, LinkError, logPlay, rotateToys, saveMilestone, updateToy } from "@/lib/play";
import { getChild, requireViewer } from "@/lib/session";
import {
  milestoneSchema,
  playLogSchema,
  rotateSchema,
  toyPatchSchema,
  toySchema,
  type MilestoneInput,
  type PlayLogInput,
  type RotateInput,
  type ToyInput,
  type ToyPatchInput,
} from "@/lib/validation/play";

export type Result = { ok: true; id?: string } | { ok: false; error: string };

async function context() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) throw new Error("No profile yet");
  return { viewer, childId: child.id };
}
const done = () => revalidatePath("/", "layout");
const firstError = (e: z.ZodError) => String(Object.values(z.flattenError(e).fieldErrors).flat().find(Boolean) ?? "Check the details");

export async function logPlaySession(input: PlayLogInput): Promise<Result> {
  const { viewer, childId } = await context();
  const v = playLogSchema.safeParse(input);
  if (!v.success) return { ok: false, error: firstError(v.error) };
  const s = await logPlay(childId, viewer, v.data);
  done();
  return { ok: true, id: s.id };
}

export async function removePlaySession(id: string): Promise<Result> {
  const { childId } = await context();
  if (!(await deletePlay(childId, String(id)))) return { ok: false, error: "Not found" };
  done();
  return { ok: true };
}

export async function setMilestone(input: MilestoneInput): Promise<Result> {
  const { viewer, childId } = await context();
  const v = milestoneSchema.safeParse(input);
  if (!v.success) return { ok: false, error: firstError(v.error) };
  try {
    const m = await saveMilestone(childId, viewer, v.data);
    done();
    return { ok: true, id: m.id };
  } catch (e) {
    if (e instanceof LinkError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function addToy(input: ToyInput): Promise<Result> {
  const { childId } = await context();
  const v = toySchema.safeParse(input);
  if (!v.success) return { ok: false, error: firstError(v.error) };
  const t = await createToy(childId, v.data);
  done();
  return { ok: true, id: t.id };
}

export async function editToy(id: string, input: ToyPatchInput): Promise<Result> {
  const { childId } = await context();
  const v = toyPatchSchema.safeParse(input);
  if (!v.success) return { ok: false, error: firstError(v.error) };
  if (!(await updateToy(childId, String(id), v.data))) return { ok: false, error: "Not found" };
  done();
  return { ok: true };
}

export async function removeToy(id: string): Promise<Result> {
  const { childId } = await context();
  if (!(await deleteToy(childId, String(id)))) return { ok: false, error: "Not found" };
  done();
  return { ok: true };
}

export async function rotateShelf(input: RotateInput): Promise<Result> {
  const { childId } = await context();
  const v = rotateSchema.safeParse(input);
  if (!v.success) return { ok: false, error: firstError(v.error) };
  await rotateToys(childId, v.data);
  done();
  return { ok: true };
}
