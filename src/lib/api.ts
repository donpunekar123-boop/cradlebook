import "server-only";

import { z } from "zod";

import { getChild, getViewer, type Viewer } from "@/lib/session";

/**
 * JSON route handlers. Each request re-checks the session, the allowlist and
 * the PIN lock (getViewer), independently of proxy.ts. Writes must also come
 * from this app's own origin: the session cookie alone is not enough.
 */

const NO_STORE = { "Cache-Control": "no-store" };

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: NO_STORE });
export const fail = (status: number, error: string, fields?: Record<string, string[] | undefined>) =>
  json({ error, ...(fields ? { fields } : {}) }, status);

function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

type Ctx = { viewer: Viewer; childId: string };

/** Runs `fn` for a signed-in, unlocked parent; otherwise answers 401/403/404. */
export async function withParent(req: Request, fn: (ctx: Ctx) => Promise<Response>): Promise<Response> {
  const viewer = await getViewer();
  if (!viewer) return fail(401, "Unauthorized");
  if (req.method !== "GET" && req.method !== "HEAD" && !sameOrigin(req)) return fail(403, "Forbidden");
  const child = await getChild();
  if (!child) return fail(404, "No profile yet");
  return fn({ viewer, childId: child.id });
}

/** Parses a JSON body with a zod schema. */
export async function readBody<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ data: z.output<S>; error?: never } | { data?: never; error: Response }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: fail(400, "Expected a JSON body") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: fail(422, "Invalid input", z.flattenError(parsed.error).fieldErrors as Record<string, string[]>) };
  return { data: parsed.data };
}

/** ?from=…&to=… as ISO instants; ?take=N. */
export function rangeParams(req: Request) {
  const sp = new URL(req.url).searchParams;
  const date = (k: string) => {
    const v = sp.get(k);
    const d = v ? new Date(v) : undefined;
    return d && !Number.isNaN(d.getTime()) ? d : undefined;
  };
  const take = Number(sp.get("take"));
  return { from: date("from"), to: date("to"), take: Number.isFinite(take) && take > 0 ? take : undefined };
}
