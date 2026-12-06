"use server";

import { cookies } from "next/headers";

import { signOut, unstable_update } from "@/auth";
import { UNLOCK_COOKIE, createUnlockToken, unlockCookieOptions, unlockTtlMs } from "@/lib/app-lock";
import { db } from "@/lib/db";
import { hashPin, isValidPin, verifyPin } from "@/lib/pin";
import { requireViewer } from "@/lib/session";

type Result = { ok: true } | { ok: false; error: string };

const LOCK_OPTIONS = new Set([0, 1, 5, 15, 60]);

export async function enablePin(pin: string, confirm: string): Promise<Result> {
  const viewer = await requireViewer();
  if (!isValidPin(pin)) return { ok: false, error: "The PIN must be exactly 4 digits." };
  if (pin !== confirm) return { ok: false, error: "Those two PINs didn’t match." };

  const pinHash = await hashPin(pin);
  const pref = await db.userPreference.upsert({
    where: { userId: viewer.id },
    create: { userId: viewer.id, pinEnabled: true, pinHash },
    update: { pinEnabled: true, pinHash, pinFailedAttempts: 0, pinLockedUntil: null },
  });
  // Unlock this browser right away so turning the lock on doesn't kick you out.
  (await cookies()).set(
    UNLOCK_COOKIE,
    await createUnlockToken(viewer.id, unlockTtlMs(pref.lockAfterMinutes)),
    unlockCookieOptions,
  );
  await unstable_update({});
  return { ok: true };
}

export async function disablePin(currentPin: string): Promise<Result> {
  const viewer = await requireViewer();
  const pref = await db.userPreference.findUnique({ where: { userId: viewer.id } });
  if (!pref?.pinHash || !(await verifyPin(currentPin, pref.pinHash))) {
    return { ok: false, error: "That’s not the current PIN." };
  }
  await db.userPreference.update({
    where: { userId: viewer.id },
    data: { pinEnabled: false, pinHash: null, pinFailedAttempts: 0, pinLockedUntil: null },
  });
  (await cookies()).delete(UNLOCK_COOKIE);
  await unstable_update({});
  return { ok: true };
}

export async function setAutoLock(minutes: number): Promise<Result> {
  const viewer = await requireViewer();
  if (!LOCK_OPTIONS.has(minutes)) return { ok: false, error: "Unsupported option." };
  const lockAfterMinutes = minutes === 0 ? null : minutes;
  await db.userPreference.upsert({
    where: { userId: viewer.id },
    create: { userId: viewer.id, lockAfterMinutes },
    update: { lockAfterMinutes },
  });
  const pref = await db.userPreference.findUnique({ where: { userId: viewer.id } });
  if (pref?.pinEnabled) {
    (await cookies()).set(
      UNLOCK_COOKIE,
      await createUnlockToken(viewer.id, unlockTtlMs(lockAfterMinutes)),
      unlockCookieOptions,
    );
  }
  await unstable_update({});
  return { ok: true };
}

export async function signOutEverywhere() {
  (await cookies()).delete(UNLOCK_COOKIE);
  await signOut({ redirectTo: "/login" });
}
