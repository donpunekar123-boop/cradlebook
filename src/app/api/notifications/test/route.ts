import { fail, json, withParent } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import { pushConfigured, pushToEmail } from "@/lib/push";

/** POST: a test notification to the signed-in parent's own phones. */
export const POST = (req: Request) =>
  withParent(req, async ({ viewer }) => {
    if (!pushConfigured()) return fail(503, "Push keys are not set on the server");
    const r = await pushToEmail(viewer.email, { title: BRAND.name, body: "Notifications are on for this phone.", url: "/settings/notifications", tag: "test" });
    if (!r.sent) return fail(404, r.expired ? "This phone's subscription expired. Turn notifications on again." : "No phone is set up for notifications yet");
    return json({ ok: true, sent: r.sent });
  });
