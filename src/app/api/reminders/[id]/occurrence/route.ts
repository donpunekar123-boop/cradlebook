import { z } from "zod";

import { fail, json, readBody, withParent } from "@/lib/api";
import { db } from "@/lib/db";
import { completeOccurrence, snoozeOccurrence } from "@/lib/reminders";

const schema = z.object({ action: z.enum(["done", "snooze"]), minutes: z.coerce.number().int().min(5).max(24 * 60).optional() });

/** PATCH { action: "done" | "snooze" }: skip the coming occurrence, or push it back. */
export const PATCH = (req: Request, ctx: RouteContext<"/api/reminders/[id]/occurrence">) =>
  withParent(req, async ({ childId }) => {
    const body = await readBody(req, schema);
    if (body.error) return body.error;
    const id = (await ctx.params).id;
    const child = await db.childProfile.findUniqueOrThrow({ where: { id: childId }, select: { dateOfBirth: true } });
    const r = body.data.action === "done" ? await completeOccurrence(childId, child.dateOfBirth, id) : await snoozeOccurrence(childId, id, body.data.minutes);
    return r ? json({ ok: true, nextTriggerAt: r.nextTriggerAt.toISOString(), enabled: r.enabled }) : fail(404, "Not found");
  });
