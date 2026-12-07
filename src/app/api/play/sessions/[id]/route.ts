import { fail, withParent } from "@/lib/api";
import { deletePlay } from "@/lib/play";

export const DELETE = (req: Request, ctx: RouteContext<"/api/play/sessions/[id]">) =>
  withParent(req, async ({ childId }) =>
    (await deletePlay(childId, (await ctx.params).id)) ? new Response(null, { status: 204 }) : fail(404, "Not found"),
  );
