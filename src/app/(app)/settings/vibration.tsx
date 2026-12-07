"use client";

import { useSyncExternalStore } from "react";

import { Segmented } from "@/components/feeding/shared";
import { haptic, hapticLevel, hapticsSupported, setHapticLevel, subscribeHaptics, type HapticLevel } from "@/lib/haptics";

const OPTIONS: { value: HapticLevel; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "light", label: "Light" },
  { value: "medium", label: "Medium" },
];

/** Shown only where the browser can vibrate (Android); iPhone browsers cannot. */
export function Vibration({ className }: { className: string }) {
  const supported = useSyncExternalStore(subscribeHaptics, hapticsSupported, () => false);
  const level = useSyncExternalStore(subscribeHaptics, hapticLevel, () => "light" as HapticLevel);
  if (!supported) return null;
  return (
    <li className={className}>
      <span>
        <span className="block">Vibration</span>
        <span className="text-label text-muted-foreground">A tick when you change tabs or pick an option</span>
      </span>
      {/* The picker plays its own sample at the new strength instead of the generic tick. */}
      <span data-haptic-off>
        <Segmented
        label="Vibration"
        value={level}
        options={OPTIONS}
        onChange={(v) => {
          setHapticLevel(v);
          haptic("tap"); // a sample at the new strength
          }}
        />
      </span>
    </li>
  );
}
