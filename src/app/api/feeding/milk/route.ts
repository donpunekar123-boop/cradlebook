import { readBody, json, rangeParams, withParent } from "@/lib/api";
import { createMilkFeed, listMilkFeeds } from "@/lib/feeding";
import { milkFeedSchema } from "@/lib/validation/feeding";

/** GET: her milk feeds, newest first (?from, ?to, ?take). POST: log one. */
export const GET = (req: Request) =>
  withParent(req, async ({ childId }) => json({ feeds: await listMilkFeeds(childId, rangeParams(req)) }));

export const POST = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, milkFeedSchema);
    if (body.error) return body.error;
    return json({ feed: await createMilkFeed(childId, viewer, body.data) }, 201);
  });
