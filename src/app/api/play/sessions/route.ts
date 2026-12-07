import { json, rangeParams, readBody, withParent } from "@/lib/api";
import { listPlaySessions, logPlay } from "@/lib/play";
import { playLogSchema } from "@/lib/validation/play";

/** GET: logged play, newest first (?take=N). POST: log a play session. */
export const GET = (req: Request) =>
  withParent(req, async ({ childId }) => json({ sessions: await listPlaySessions(childId, rangeParams(req).take) }));

export const POST = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, playLogSchema);
    if (body.error) return body.error;
    return json({ session: await logPlay(childId, viewer, body.data) }, 201);
  });
