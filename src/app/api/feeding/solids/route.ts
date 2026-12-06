import { json, rangeParams, readBody, withParent } from "@/lib/api";
import { createSolidMeal, listSolidMeals } from "@/lib/feeding";
import { solidMealSchema } from "@/lib/validation/feeding";

/** GET: her solid meals, newest first (?from, ?to, ?take). POST: log one; isFirstTime is set here. */
export const GET = (req: Request) =>
  withParent(req, async ({ childId }) => json({ meals: await listSolidMeals(childId, rangeParams(req)) }));

export const POST = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, solidMealSchema);
    if (body.error) return body.error;
    return json({ meal: await createSolidMeal(childId, viewer, body.data) }, 201);
  });
