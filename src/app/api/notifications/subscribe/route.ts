import { json, readBody, withParent } from "@/lib/api";
import { db } from "@/lib/db";
import { loggedByFor } from "@/lib/feeding";
import { updatePreferences } from "@/lib/notifications";
import { subscriptionSchema, unsubscribeSchema } from "@/lib/validation/reminders";

/** POST: save this phone's push subscription for the signed-in parent. */
export const POST = (req: Request) =>
  withParent(req, async ({ viewer }) => {
    const body = await readBody(req, subscriptionSchema);
    if (body.error) return body.error;
    const v = body.data;
    const data = {
      userEmail: viewer.email.toLowerCase(),
      parentRole: loggedByFor(viewer),
      p256dh: v.keys.p256dh,
      auth: v.keys.auth,
      deviceLabel: v.deviceLabel ?? null,
    };
    await db.pushSubscription.upsert({ where: { endpoint: v.endpoint }, create: { endpoint: v.endpoint, ...data }, update: data });
    await updatePreferences(viewer, { pushEnabled: true });
    return json({ ok: true }, 201);
  });

/** DELETE { endpoint }: forget this phone. */
export const DELETE = (req: Request) =>
  withParent(req, async ({ viewer }) => {
    const body = await readBody(req, unsubscribeSchema);
    if (body.error) return body.error;
    await db.pushSubscription.deleteMany({ where: { endpoint: body.data.endpoint, userEmail: viewer.email.toLowerCase() } });
    return json({ ok: true });
  });
