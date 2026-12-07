import { json, readBody, withParent } from "@/lib/api";
import { rotateToys } from "@/lib/play";
import { rotateSchema } from "@/lib/validation/play";

/** POST { out: [...ids], in: [...ids] }: move toys between shelf and storage together. */
export const POST = (req: Request) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, rotateSchema);
    if (body.error) return body.error;
    return json({ toys: await rotateToys(childId, body.data) });
  });
