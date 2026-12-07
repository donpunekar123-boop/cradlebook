import { timingSafeEqual } from "node:crypto";

import { dispatch } from "@/lib/notifications";

/**
 * The scheduler's door. Not behind the sign-in: it is called by Vercel Cron or
 * cron-job.org with `Authorization: Bearer <CRON_SECRET>`, and does nothing
 * without that exact secret. It never returns private data, only counts.
 */
function authorised(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

async function run(req: Request) {
  if (!authorised(req)) return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const summary = await dispatch(new Date());
  return Response.json({ ok: true, ...summary }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = run;
export const POST = run;
