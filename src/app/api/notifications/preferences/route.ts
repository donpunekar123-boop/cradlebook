import { json, readBody, withParent } from "@/lib/api";
import { getPreferences, updatePreferences } from "@/lib/notifications";
import { preferenceSchema } from "@/lib/validation/reminders";

/** GET / PUT: the signed-in parent's quiet hours, time zone and vaccine lead days. */
export const GET = (req: Request) => withParent(req, async ({ viewer }) => json({ preferences: await getPreferences(viewer) }));

export const PUT = (req: Request) =>
  withParent(req, async ({ viewer }) => {
    const body = await readBody(req, preferenceSchema);
    if (body.error) return body.error;
    return json({ preferences: await updatePreferences(viewer, body.data) });
  });
