import { fail, json, readBody, withParent } from "@/lib/api";
import { deleteLetter, readLetter, updateLetter } from "@/lib/keepsakes";
import { letterSchema } from "@/lib/validation/keepsakes";

/** GET: the full letter, including a sealed one (a parent is peeking). */
export const GET = (req: Request, ctx: RouteContext<"/api/keepsakes/letters/[id]">) =>
  withParent(req, async ({ childId }) => {
    const letter = await readLetter(childId, (await ctx.params).id);
    return letter ? json({ letter }) : fail(404, "Not found");
  });

/** PUT / DELETE: only by the parent who wrote it. */
export const PUT = (req: Request, ctx: RouteContext<"/api/keepsakes/letters/[id]">) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, letterSchema);
    if (body.error) return body.error;
    return (await updateLetter(childId, viewer, (await ctx.params).id, body.data)) ? json({ ok: true }) : fail(404, "Not found");
  });

export const DELETE = (req: Request, ctx: RouteContext<"/api/keepsakes/letters/[id]">) =>
  withParent(req, async ({ viewer, childId }) =>
    (await deleteLetter(childId, viewer, (await ctx.params).id)) ? new Response(null, { status: 204 }) : fail(404, "Not found"),
  );
