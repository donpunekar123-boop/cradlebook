import { json, readBody, withParent } from "@/lib/api";
import { createToy, listToys } from "@/lib/play";
import { toySchema } from "@/lib/validation/play";

/** GET: every toy, on the shelf and in storage. POST: add one. */
export const GET = (req: Request) => withParent(req, async ({ childId }) => json({ toys: await listToys(childId) }));

export const POST = (req: Request) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, toySchema);
    if (body.error) return body.error;
    return json({ toy: await createToy(childId, body.data) }, 201);
  });
