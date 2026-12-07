import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import { authConfig } from "@/auth.config";
import { isEmailAllowed } from "@/lib/allowlist";
import {
  UNLOCK_COOKIE,
  createUnlockToken,
  unlockCookieOptions,
  unlockTtlMs,
  verifyUnlockToken,
} from "@/lib/app-lock";

const { auth } = NextAuth(authConfig);

/**
 * The only routes reachable without an allowed session. /api/cron/ checks its
 * own CRON_SECRET bearer token instead and returns no private data.
 */
const isPublic = (p: string) => p === "/login" || p.startsWith("/api/auth/") || p.startsWith("/api/cron/");
/** Reachable while signed in but PIN-locked. */
const isLockExempt = (p: string) => p === "/lock" || p.startsWith("/api/auth/");

function deny(isApi: boolean, url: URL, status: 401 | 423, to: string, params: Record<string, string>) {
  if (isApi) {
    return NextResponse.json({ error: status === 401 ? "unauthorized" : "locked" }, { status });
  }
  const dest = new URL(to, url);
  for (const [k, v] of Object.entries(params)) dest.searchParams.set(k, v);
  return NextResponse.redirect(dest);
}

export default auth(async (req) => {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const user = req.auth?.user;
  const signedIn = Boolean(user?.id);
  // Gate #2: re-check the allowlist on every request, so removing an email
  // from ALLOWED_EMAILS locks that person out immediately, even mid-session.
  const allowed = signedIn && isEmailAllowed(user?.email);

  if (isPublic(pathname)) {
    if (allowed && pathname === "/login") return NextResponse.redirect(new URL("/", req.nextUrl));
    return NextResponse.next();
  }

  if (!allowed) {
    const params: Record<string, string> = signedIn
      ? { error: "AccessDenied" }
      : { next: pathname + search };
    return deny(isApi, req.nextUrl, 401, "/login", params);
  }

  // Optional PIN app lock.
  if (user!.pinEnabled && !isLockExempt(pathname)) {
    const cookie = req.cookies.get(UNLOCK_COOKIE)?.value;
    if (!(await verifyUnlockToken(cookie, user!.id))) {
      return deny(isApi, req.nextUrl, 423, "/lock", { next: pathname + search });
    }
    // Sliding inactivity timeout: real navigations extend the unlock window.
    if (user!.lockAfterMinutes && !isApi && req.method === "GET") {
      const res = NextResponse.next();
      res.cookies.set(
        UNLOCK_COOKIE,
        await createUnlockToken(user!.id, unlockTtlMs(user!.lockAfterMinutes)),
        unlockCookieOptions,
      );
      return res;
    }
  }

  return NextResponse.next();
});

export const config = {
  // Everything except framework assets and the public PWA files (manifest,
  // icons, service worker, offline page), none of which hold private data.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|icons/|sw.js|offline.html|robots.txt).*)",
  ],
};
