import { json, readBody, withParent } from "@/lib/api";
import { listTeeth, saveTooth } from "@/lib/keepsakes";
import { toothSchema } from "@/lib/validation/keepsakes";

/** GET: the teeth logged so far. PUT: set one tooth's status, date and notes. */
export const GET = (req: Request) => withParent(req, async ({ childId }) => json({ teeth: await listTeeth(childId) }));

export const PUT = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, toothSchema);
    if (body.error) return body.error;
    return json({ tooth: await saveTooth(childId, viewer, body.data) });
  });
