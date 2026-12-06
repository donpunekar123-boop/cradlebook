"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireViewer } from "@/lib/session";
import type { Units } from "@/lib/units";

export async function setUnits(units: Units) {
  const viewer = await requireViewer();
  if (units !== "METRIC" && units !== "IMPERIAL") return;
  await db.userPreference.upsert({
    where: { userId: viewer.id },
    update: { unitSystem: units },
    create: { userId: viewer.id, unitSystem: units },
  });
  revalidatePath("/", "layout");
}
