import { fail, json, readBody, withParent } from "@/lib/api";
import { LinkError, listMilestoneProgress, saveMilestone } from "@/lib/play";
import { milestoneSchema } from "@/lib/validation/play";

/** GET: milestone progress. PUT: set one milestone's state, date, links and notes. */
export const GET = (req: Request) =>
  withParent(req, async ({ childId }) => json({ milestones: await listMilestoneProgress(childId) }));

export const PUT = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, milestoneSchema);
    if (body.error) return body.error;
    try {
      return json({ milestone: await saveMilestone(childId, viewer, body.data) });
    } catch (e) {
      if (e instanceof LinkError) return fail(422, e.message);
      throw e;
    }
  });
