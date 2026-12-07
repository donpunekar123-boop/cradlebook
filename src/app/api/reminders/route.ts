import { json, readBody, withParent } from "@/lib/api";
import { db } from "@/lib/db";
import { getPreferences } from "@/lib/notifications";
import { createReminder, ensureBuiltins, listReminders } from "@/lib/reminders";
import { reminderSchema } from "@/lib/validation/reminders";

/** GET: built-in and custom reminders. POST: add a custom one. */
export const GET = (req: Request) =>
  withParent(req, async ({ childId }) => {
    const child = await db.childProfile.findUniqueOrThrow({ where: { id: childId }, select: { dateOfBirth: true } });
    await ensureBuiltins(childId, child.dateOfBirth);
    return json({ reminders: await listReminders(childId) });
  });

export const POST = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, reminderSchema);
    if (body.error) return body.error;
    const [child, pref] = await Promise.all([
      db.childProfile.findUniqueOrThrow({ where: { id: childId }, select: { dateOfBirth: true } }),
      getPreferences(viewer),
    ]);
    return json({ reminder: await createReminder(childId, child.dateOfBirth, pref.timezone, body.data) }, 201);
  });
