import { db } from "@/lib/db";
import { getChild, getViewer } from "@/lib/session";
import { readStream, viewKeyFor } from "@/lib/storage";

/**
 * The only way private files leave the server. Re-checks the session, the
 * allowlist and the PIN lock (getViewer) on every request, independently of
 * proxy.ts, and only serves media that belongs to her.
 *   ?thumb=1     small WebP preview, when one exists
 *   ?view=1      screen-sized WebP for viewing, else the original
 *   ?download=1  as an attachment instead of inline
 */
export async function GET(req: Request, ctx: RouteContext<"/api/media/[id]">) {
  const { id } = await ctx.params;
  // The three lookups run together (one database round trip, not three): a page
  // of thumbnails makes one of these requests per photo. Nothing is sent unless
  // the viewer check passes.
  const [viewer, child, found] = await Promise.all([
    getViewer(),
    getChild(),
    db.mediaItem.findUnique({
      where: { id },
      select: { childId: true, storageKey: true, thumbnailKey: true, mimeType: true, originalName: true },
    }),
  ]);
  if (!viewer) return new Response("Unauthorized", { status: 401, headers: { "Cache-Control": "no-store" } });
  const item = child && found?.childId === child.id ? found : null;
  if (!item) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  const url = new URL(req.url);
  const thumb = url.searchParams.get("thumb") === "1" && item.thumbnailKey;
  const wantView = !thumb && url.searchParams.get("view") === "1" && item.mimeType.startsWith("image/");
  // Stored files never change, so the id is a strong validator. "no-cache" means
  // the browser must come back (and pass the checks above) before reusing a copy.
  const etag = `"${id}${thumb ? "-t" : wantView ? "-v" : ""}"`;
  const cache = { "Cache-Control": "private, no-cache", ETag: etag };
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: cache });
  // Photos stored before the screen-sized copy existed fall back to the original.
  const view = wantView ? await readStream(viewKeyFor(item.storageKey)) : null;
  const file = view ?? (await readStream(thumb ? item.thumbnailKey! : item.storageKey));
  if (!file) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  const name = (item.originalName || "file").replace(/[\r\n"]/g, "");
  const disposition = url.searchParams.get("download") === "1" ? "attachment" : "inline";
  return new Response(file.stream, {
    headers: {
      "Content-Type": thumb || view ? "image/webp" : item.mimeType,
      "Content-Length": String(file.size),
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(name)}`,
      ...cache,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": item.mimeType === "application/pdf" ? "default-src 'none'; object-src 'self'" : "default-src 'none'; sandbox",
    },
  });
}
