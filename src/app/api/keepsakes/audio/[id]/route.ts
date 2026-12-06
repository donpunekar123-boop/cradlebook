import { fail, json, readBody, withParent } from "@/lib/api";
import { deleteAudio, updateAudio } from "@/lib/keepsakes";
import { audioPatchSchema } from "@/lib/validation/keepsakes";

export const PATCH = (req: Request, ctx: RouteContext<"/api/keepsakes/audio/[id]">) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, audioPatchSchema);
    if (body.error) return body.error;
    const recording = await updateAudio(childId, (await ctx.params).id, body.data);
    return recording ? json({ recording }) : fail(404, "Not found");
  });

export const DELETE = (req: Request, ctx: RouteContext<"/api/keepsakes/audio/[id]">) =>
  withParent(req, async ({ childId }) =>
    (await deleteAudio(childId, (await ctx.params).id)) ? new Response(null, { status: 204 }) : fail(404, "Not found"),
  );
