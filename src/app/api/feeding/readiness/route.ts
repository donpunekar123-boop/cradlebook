import { json, readBody, withParent } from "@/lib/api";
import { listReadiness, setReadiness } from "@/lib/feeding";
import { readinessSchema } from "@/lib/validation/feeding";

/** GET: the readiness signs ticked so far. PUT: tick or untick one sign. */
export const GET = (req: Request) => withParent(req, async ({ childId }) => json({ signs: await listReadiness(childId) }));

export const PUT = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, readinessSchema);
    if (body.error) return body.error;
    return json({ sign: await setReadiness(childId, viewer, body.data) });
  });
