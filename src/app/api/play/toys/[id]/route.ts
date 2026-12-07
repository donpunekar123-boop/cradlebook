import { fail, json, readBody, withParent } from "@/lib/api";
import { deleteToy, updateToy } from "@/lib/play";
import { toyPatchSchema } from "@/lib/validation/play";

export const PATCH = (req: Request, ctx: RouteContext<"/api/play/toys/[id]">) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, toyPatchSchema);
    if (body.error) return body.error;
    const toy = await updateToy(childId, (await ctx.params).id, body.data);
    return toy ? json({ toy }) : fail(404, "Not found");
  });

export const DELETE = (req: Request, ctx: RouteContext<"/api/play/toys/[id]">) =>
  withParent(req, async ({ childId }) =>
    (await deleteToy(childId, (await ctx.params).id)) ? new Response(null, { status: 204 }) : fail(404, "Not found"),
  );
