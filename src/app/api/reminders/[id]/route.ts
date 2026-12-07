import { fail, json, readBody, withParent } from "@/lib/api";
import { db } from "@/lib/db";
import { deleteReminder, updateReminder } from "@/lib/reminders";
import { reminderPatchSchema } from "@/lib/validation/reminders";

export const PATCH = (req: Request, ctx: RouteContext<"/api/reminders/[id]">) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, reminderPatchSchema);
    if (body.error) return body.error;
    const child = await db.childProfile.findUniqueOrThrow({ where: { id: childId }, select: { dateOfBirth: true } });
    const r = await updateReminder(childId, child.dateOfBirth, (await ctx.params).id, body.data);
    return r ? json({ reminder: r }) : fail(404, "Not found");
  });

/** Only custom reminders can be deleted; switch a built-in off instead. */
export const DELETE = (req: Request, ctx: RouteContext<"/api/reminders/[id]">) =>
  withParent(req, async ({ childId }) =>
    (await deleteReminder(childId, (await ctx.params).id)) ? new Response(null, { status: 204 }) : fail(404, "Not found, or a built-in reminder"),
  );
