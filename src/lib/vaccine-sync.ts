import "server-only";

import { db } from "@/lib/db";
import { dueDate, getSchedule, offsetDays } from "@/lib/vaccines";

/**
 * Lay out (or re-lay out) the child's doses for the chosen schedule. Idempotent.
 * - Adds any dose of the schedule that isn't there yet.
 * - Recomputes due dates of not-yet-given doses (the date of birth may have changed).
 * - Removes not-yet-given doses that belong to a schedule no longer followed.
 * Doses marked given or skipped are never touched.
 */
export async function syncVaccineSchedule(child: { id: string; dateOfBirth: Date; vaccineSchedule: string }) {
  const schedule = getSchedule(child.vaccineSchedule);
  await db.$transaction(async (tx) => {
    await tx.vaccineRecord.deleteMany({
      where: { childId: child.id, status: "UPCOMING", ...(schedule ? { NOT: { scheduleKey: schedule.key } } : {}) },
    });
    if (!schedule) return;
    const existing = await tx.vaccineRecord.findMany({
      where: { childId: child.id, scheduleKey: schedule.key },
      select: { id: true, vaccineCode: true, doseLabel: true, status: true },
    });
    const byKey = new Map(existing.map((r) => [`${r.vaccineCode}|${r.doseLabel}`, r]));
    const create = [];
    for (const [i, d] of schedule.doses.entries()) {
      const due = dueDate(child.dateOfBirth, d.at);
      const found = byKey.get(`${d.code}|${d.dose}`);
      const fields = { vaccineName: d.name, recommendedAgeDays: offsetDays(d.at), sortOrder: i };
      if (!found) {
        create.push({ childId: child.id, scheduleKey: schedule.key, vaccineCode: d.code, doseLabel: d.dose, dueDate: due, ...fields });
      } else if (found.status === "UPCOMING") {
        await tx.vaccineRecord.update({ where: { id: found.id }, data: { dueDate: due, ...fields } });
      }
    }
    if (create.length) await tx.vaccineRecord.createMany({ data: create, skipDuplicates: true });
  });
}
