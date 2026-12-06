import { json, readBody, withParent } from "@/lib/api";
import { createLetter, listLetters } from "@/lib/keepsakes";
import { letterSchema } from "@/lib/validation/keepsakes";

/** GET: letters; sealed ones come without a body until their day. POST: write one. */
export const GET = (req: Request) => withParent(req, async ({ childId }) => json({ letters: await listLetters(childId) }));

export const POST = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const body = await readBody(req, letterSchema);
    if (body.error) return body.error;
    return json({ letter: await createLetter(childId, viewer, body.data) }, 201);
  });
