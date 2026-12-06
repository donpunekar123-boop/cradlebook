import { z } from "zod";

import { fail, json, withParent } from "@/lib/api";
import { AudioError, listAudio, saveAudio } from "@/lib/keepsakes";
import { audioMetaSchema } from "@/lib/validation/keepsakes";

/** GET: her recordings (metadata only; audio streams from /api/media/audio/[id]). POST: multipart upload. */
export const GET = (req: Request) => withParent(req, async ({ childId }) => json({ recordings: await listAudio(childId) }));

export const POST = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return fail(400, "Expected multipart form data");
    }
    const file = form.get("file");
    if (!(file instanceof File)) return fail(422, "Attach the recording as 'file'");
    const meta = audioMetaSchema.safeParse(Object.fromEntries([...form.entries()].filter(([k]) => k !== "file")));
    if (!meta.success) return fail(422, "Invalid input", z.flattenError(meta.error).fieldErrors as Record<string, string[]>);
    try {
      const { storageKey: _key, ...recording } = await saveAudio(childId, viewer, file, meta.data);
      void _key;
      return json({ recording }, 201);
    } catch (e) {
      if (e instanceof AudioError) return fail(422, e.message);
      throw e;
    }
  });
