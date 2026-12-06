"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

import type { Units } from "@/lib/units";

// The signed-in parent's unit preference, for client components such as the
// quick-add sheet. The server sets it through <UnitsBridge>; pages that render
// numbers on the server read the preference directly.
let current: Units = "METRIC";
const listeners = new Set<() => void>();
const set = (u: Units) => {
  if (u === current) return;
  current = u;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useUnits = () => useSyncExternalStore(subscribe, () => current, () => "METRIC" as Units);
export const setClientUnits = set;

export function UnitsBridge({ units }: { units: Units }) {
  useLayoutEffect(() => set(units), [units]);
  return null;
}
