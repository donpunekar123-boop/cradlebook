import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";
import type { Units } from "@/lib/units";

/**
 * A parent's preference row, read once per render: the PIN check and the units
 * readout share it instead of each going to the database.
 */
export const preferenceOf = cache((userId: string) => db.userPreference.findUnique({ where: { userId } }));

export async function getUnits(userId: string): Promise<Units> {
  return (await preferenceOf(userId))?.unitSystem ?? "METRIC";
}
