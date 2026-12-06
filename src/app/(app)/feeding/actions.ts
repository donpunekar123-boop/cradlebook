"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  createMilkFeed,
  createSolidMeal,
  deleteMilkFeed,
  deleteSolidMeal,
  setReadiness,
} from "@/lib/feeding";
import { getChild, requireViewer } from "@/lib/session";
import { milkFeedSchema, readinessSchema, solidMealSchema, type MilkFeedInput, type SolidMealInput } from "@/lib/validation/feeding";

export type FeedingResult = { ok: true; id: string } | { ok: false; error: string; fields?: Record<string, string[] | undefined> };

async function context() {
  const viewer = await requireViewer();
  const child = await getChild();
  if (!child) throw new Error("No profile yet");
  return { viewer, childId: child.id };
}

const done = () => revalidatePath("/", "layout");

function invalid(error: z.ZodError): FeedingResult {
  const fields = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  const first = Object.values(fields).flat().find(Boolean);
  return { ok: false, error: first ?? "Check the details", fields };
}

export async function logMilkFeed(input: MilkFeedInput): Promise<FeedingResult> {
  const { viewer, childId } = await context();
  const parsed = milkFeedSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const feed = await createMilkFeed(childId, viewer, parsed.data);
  done();
  return { ok: true, id: feed.id };
}

export async function removeMilkFeed(id: string) {
  const { childId } = await context();
  const ok = await deleteMilkFeed(childId, String(id));
  if (ok) done();
  return { ok };
}

export async function logSolidMeal(input: SolidMealInput): Promise<FeedingResult> {
  const { viewer, childId } = await context();
  const parsed = solidMealSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const meal = await createSolidMeal(childId, viewer, parsed.data);
  done();
  return { ok: true, id: meal.id };
}

export async function removeSolidMeal(id: string) {
  const { childId } = await context();
  const ok = await deleteSolidMeal(childId, String(id));
  if (ok) done();
  return { ok };
}

export async function markReadiness(sign: string, checked: boolean) {
  const { viewer, childId } = await context();
  const parsed = readinessSchema.safeParse({ sign, checked });
  if (!parsed.success) return { ok: false };
  await setReadiness(childId, viewer, parsed.data);
  done();
  return { ok: true };
}
