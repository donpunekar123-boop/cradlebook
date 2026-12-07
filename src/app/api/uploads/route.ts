import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

import { getViewer } from "@/lib/session";
import { usesBlob } from "@/lib/storage";
import { ACCEPT, INCOMING_PREFIX, MAX_FILE_BYTES } from "@/lib/upload-rules";

const noStore = { "Cache-Control": "no-store" };

/**
 * Issues short-lived tokens so the browser can send a file straight to the
 * private Blob store, past Vercel's 4.5 MB request limit. Only a signed-in,
 * unlocked parent gets one, and only for a path under "incoming/". Files land
 * there for at most a day: the form's server action reads, checks and re-encodes
 * each one into permanent storage, then deletes the incoming copy.
 */
export async function POST(req: Request) {
  if (!usesBlob) return Response.json({ error: "Direct uploads are off" }, { status: 404, headers: noStore });
  if (!(await getViewer())) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });

  const body = (await req.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(INCOMING_PREFIX) || pathname.includes("..")) throw new Error("Bad path");
        return {
          addRandomSuffix: false,
          allowOverwrite: false,
          allowedContentTypes: ACCEPT.split(","),
          maximumSizeInBytes: MAX_FILE_BYTES,
          ttlDays: 1,
        };
      },
    });
    return Response.json(result, { headers: noStore });
  } catch (e) {
    console.error("upload token failed", e);
    return Response.json({ error: "Upload refused" }, { status: 400, headers: noStore });
  }
}
