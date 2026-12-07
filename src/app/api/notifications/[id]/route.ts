import { fail, json, readBody, withParent } from "@/lib/api";
import { markNotification } from "@/lib/notifications";
import { notificationActionSchema } from "@/lib/validation/reminders";

/** PATCH { action: "read" | "done" | "snooze", minutes? }. */
export const PATCH = (req: Request, ctx: RouteContext<"/api/notifications/[id]">) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, notificationActionSchema);
    if (body.error) return body.error;
    const n = await markNotification(childId, viewer, (await ctx.params).id, body.data.action, body.data.minutes);
    return n ? json({ ok: true }) : fail(404, "Not found");
  });
