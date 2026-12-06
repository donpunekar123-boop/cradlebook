"use server";

import { cookies } from "next/headers";

import { signOut, unstable_update } from "@/auth";
import { UNLOCK_COOKIE, createUnlockToken, unlockCookieOptions, unlockTtlMs } from "@/lib/app-lock";
import { db } from "@/lib/db";
import { isValidPin, lockoutFor, verifyPin } from "@/lib/pin";
import { requireViewer } from "@/lib/session";

export type UnlockResult =
  | { ok: true }
  | { ok: false; error: "wrong"; attemptsLeft: number }
  | { ok: false; error: "cooldown"; retryAt: number };

export async function unlock(pin: string): Promise<UnlockResult> {
  const viewer = await requireViewer({ allowLocked: true });
  const pref = await db.userPreference.findUnique({ where: { userId: viewer.id } });

  // Lock was turned off (another device, or `npm run pin:reset`): refresh the
  // session token so the proxy stops sending this browser to /lock.
  if (!pref?.pinEnabled || !pref.pinHash) {
    await unstable_update({});
    return { ok: true };
  }

  if (pref.pinLockedUntil && pref.pinLockedUntil.getTime() > Date.now()) {
    return { ok: false, error: "cooldown", retryAt: pref.pinLockedUntil.getTime() };
  }

  if (isValidPin(pin) && (await verifyPin(pin, pref.pinHash))) {
    await db.userPreference.update({
      where: { userId: viewer.id },
      data: { pinFailedAttempts: 0, pinLockedUntil: null },
    });
    (await cookies()).set(
      UNLOCK_COOKIE,
      await createUnlockToken(viewer.id, unlockTtlMs(pref.lockAfterMinutes)),
      unlockCookieOptions,
    );
    return { ok: true };
  }

  const failed = pref.pinFailedAttempts + 1;
  const lockMs = lockoutFor(failed);
  await db.userPreference.update({
    where: { userId: viewer.id },
    data: {
      pinFailedAttempts: failed,
      pinLockedUntil: lockMs ? new Date(Date.now() + lockMs) : null,
    },
  });
  if (lockMs) return { ok: false, error: "cooldown", retryAt: Date.now() + lockMs };
  return { ok: false, error: "wrong", attemptsLeft: 5 - (failed % 5) };
}

/** Signs out fully. The PIN lock still applies after signing back in. */
export async function lockAndSignOut() {
  (await cookies()).delete(UNLOCK_COOKIE);
  await signOut({ redirectTo: "/login" });
}
