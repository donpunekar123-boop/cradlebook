import { fail, json, readBody, withParent } from "@/lib/api";
import { deleteMilkFeed, updateMilkFeed } from "@/lib/feeding";
import { milkFeedPatchSchema } from "@/lib/validation/feeding";

export const PATCH = (req: Request, ctx: RouteContext<"/api/feeding/milk/[id]">) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, milkFeedPatchSchema);
    if (body.error) return body.error;
    const feed = await updateMilkFeed(childId, (await ctx.params).id, body.data);
    return feed ? json({ feed }) : fail(404, "Not found");
  });

export const DELETE = (req: Request, ctx: RouteContext<"/api/feeding/milk/[id]">) =>
  withParent(req, async ({ childId }) =>
    (await deleteMilkFeed(childId, (await ctx.params).id)) ? new Response(null, { status: 204 }) : fail(404, "Not found"),
  );
