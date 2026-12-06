import "server-only";

import { db } from "@/lib/db";
import type { Units } from "@/lib/units";

export async function getUnits(userId: string): Promise<Units> {
  const pref = await db.userPreference.findUnique({ where: { userId }, select: { unitSystem: true } });
  return pref?.unitSystem ?? "METRIC";
}
