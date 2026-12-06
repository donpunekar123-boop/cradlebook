import { db } from "@/lib/db";
import { getChild, getViewer } from "@/lib/session";
import { readRange, readStream } from "@/lib/storage";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Her recordings leave the server only here. Re-checks the session, allowlist
 * and PIN on every request. Supports Range requests, which Safari needs to
 * play and seek audio.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/media/audio/[id]">) {
  const viewer = await getViewer();
  if (!viewer) return new Response("Unauthorized", { status: 401, headers: NO_STORE });
  const child = await getChild();
  const { id } = await ctx.params;
  const item = child
    ? await db.audioKeepsake.findFirst({ where: { id, childId: child.id }, select: { storageKey: true, mimeType: true, sizeBytes: true } })
    : null;
  if (!item) return new Response("Not found", { status: 404, headers: NO_STORE });

  const size = item.sizeBytes;
  const base = {
    "Content-Type": item.mimeType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-cache",
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
  };

  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range) {
    let start = range[1] ? Number(range[1]) : NaN;
    let end = range[2] ? Number(range[2]) : size - 1;
    if (Number.isNaN(start)) {
      // "bytes=-500": the last 500 bytes
      start = Math.max(0, size - end);
      end = size - 1;
    }
    end = Math.min(end, size - 1);
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${size}` } });
    }
    const stream = await readRange(item.storageKey, start, end);
    if (!stream) return new Response("Not found", { status: 404, headers: NO_STORE });
    return new Response(stream, {
      status: 206,
      headers: { ...base, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }

  const file = await readStream(item.storageKey);
  if (!file) return new Response("Not found", { status: 404, headers: NO_STORE });
  return new Response(file.stream, { headers: { ...base, "Content-Length": String(file.size) } });
}
