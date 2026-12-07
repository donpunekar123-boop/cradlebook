"use client";

import { useSyncExternalStore } from "react";

import { PILLAR_SHORT, type Pillar } from "@/data/dev-sources";
import { dayKey } from "@/components/feeding/shared";
import { exactAge } from "@/lib/age";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/** Her local calendar day ("2026-12-06") after hydration; null on the server. */
export function useLocalDay() {
  return useSyncExternalStore(noop, () => dayKey(new Date()), () => null);
}

/** Whole months of age on a local day. */
export function monthsOld(dob: string, day: string) {
  const [y, m, d] = dob.split("-").map(Number);
  const [ty, tm, td] = day.split("-").map(Number);
  const a = exactAge(new Date(y, m - 1, d), new Date(ty, tm - 1, td));
  return a.years * 12 + a.months;
}

export function PillarBadge({ pillar, className }: { pillar: Pillar; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full bg-lavender-soft px-2.5 text-[0.75rem] font-medium text-link", className)}>
      {PILLAR_SHORT[pillar]}
    </span>
  );
}

export const field = "w-full rounded-lg border border-input bg-surface px-3 text-sm";
