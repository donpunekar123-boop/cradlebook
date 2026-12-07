import "server-only";

import webpush, { WebPushError } from "web-push";

import type { Parent } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/**
 * Web Push with VAPID keys (README: "Notifications"). Payloads hold only a
 * title, a short line and an in-app link: no photos, no records. Subscriptions
 * the push service says are gone (404 / 410) are deleted.
 */

export const vapidPublicKey = () => process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || null;

let configured: string | null = null;
export function pushConfigured() {
  const pub = vapidPublicKey();
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  const key = `${pub}:${priv}`;
  if (configured !== key) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:parents@example.com", pub, priv);
    configured = key;
  }
  return true;
}

export type PushPayload = { title: string; body: string; url?: string | null; tag?: string };

type Target = { id: string; endpoint: string; p256dh: string; auth: string };

async function sendOne(sub: Target, payload: PushPayload) {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify({ title: payload.title, body: payload.body, url: payload.url ?? "/", tag: payload.tag }),
      { TTL: 60 * 60 * 12, urgency: "normal" },
    );
    return "sent" as const;
  } catch (e) {
    if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
      await db.pushSubscription.deleteMany({ where: { id: sub.id } });
      return "expired" as const;
    }
    console.error("[cradlebook] push failed", e instanceof WebPushError ? e.statusCode : e);
    return "failed" as const;
  }
}

/** Sends to every device of the given parents. Returns counts. */
export async function pushToParents(roles: Parent[], payload: PushPayload) {
  const result = { sent: 0, expired: 0, failed: 0 };
  if (!roles.length || !pushConfigured()) return result;
  const subs = await db.pushSubscription.findMany({ where: { parentRole: { in: roles } } });
  const outcomes = await Promise.all(subs.map((s) => sendOne(s, payload)));
  for (const o of outcomes) result[o]++;
  return result;
}

/** Sends to one parent's own devices (the test button). */
export async function pushToEmail(email: string, payload: PushPayload) {
  const result = { sent: 0, expired: 0, failed: 0 };
  if (!pushConfigured()) return result;
  const subs = await db.pushSubscription.findMany({ where: { userEmail: email.toLowerCase() } });
  const outcomes = await Promise.all(subs.map((s) => sendOne(s, payload)));
  for (const o of outcomes) result[o]++;
  return result;
}
