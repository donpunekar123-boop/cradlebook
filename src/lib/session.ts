import "server-only";

import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/auth";
import { parentRoleFor, type ParentRole } from "@/lib/allowlist";
import { UNLOCK_COOKIE, verifyUnlockToken } from "@/lib/app-lock";
import { db } from "@/lib/db";
import { preferenceOf } from "@/lib/prefs";

export type Viewer = { id: string; email: string; role: ParentRole; name: string | null; image: string | null };

/**
 * Gate #3 (defence in depth, independent of proxy.ts): the allowlist and the
 * PIN lock are re-checked against the database inside every page, route
 * handler and server action. Returns null instead of redirecting, for APIs.
 */
export function getViewer(opts: { allowLocked?: boolean } = {}): Promise<Viewer | null> {
  return viewerFor(Boolean(opts.allowLocked));
}

/** Memoised per render, so the layout and the page share one check. */
const viewerFor = cache(async (allowLocked: boolean): Promise<Viewer | null> => {
  // Auth.js uses crypto.getRandomValues() before touching cookies; tell Cache
  // Components this is per-request work so it is never part of a static shell.
  await io();
  const session = await auth();
  const u = session?.user;
  const role = parentRoleFor(u?.email);
  if (!u?.id || !u.email || !role) return null;

  if (!allowLocked) {
    const pref = await preferenceOf(u.id);
    if (pref?.pinEnabled) {
      const token = (await cookies()).get(UNLOCK_COOKIE)?.value;
      if (!(await verifyUnlockToken(token, u.id))) return null;
    }
  }
  return { id: u.id, email: u.email, role, name: u.name ?? null, image: u.image ?? null };
});

/** For pages and server actions: redirects to /login or /lock as appropriate. */
export async function requireViewer(opts: { allowLocked?: boolean } = {}): Promise<Viewer> {
  const viewer = await getViewer(opts);
  if (viewer) return viewer;
  // Distinguish "locked" from "not signed in" so the redirect is right.
  const signedIn = await getViewer({ allowLocked: true });
  redirect(signedIn ? "/lock" : "/login");
}

/** Only one child per installation; null means onboarding hasn't happened yet. */
export const getChild = cache(() => db.childProfile.findFirst({ orderBy: { createdAt: "asc" } }));
