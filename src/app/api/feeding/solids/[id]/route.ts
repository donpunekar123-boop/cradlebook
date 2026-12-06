import { fail, json, readBody, withParent } from "@/lib/api";
import { deleteSolidMeal, updateSolidMeal } from "@/lib/feeding";
import { solidMealPatchSchema } from "@/lib/validation/feeding";

export const PATCH = (req: Request, ctx: RouteContext<"/api/feeding/solids/[id]">) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, solidMealPatchSchema);
    if (body.error) return body.error;
    const meal = await updateSolidMeal(childId, (await ctx.params).id, body.data);
    return meal ? json({ meal }) : fail(404, "Not found");
  });

export const DELETE = (req: Request, ctx: RouteContext<"/api/feeding/solids/[id]">) =>
  withParent(req, async ({ childId }) =>
    (await deleteSolidMeal(childId, (await ctx.params).id)) ? new Response(null, { status: 204 }) : fail(404, "Not found"),
  );
