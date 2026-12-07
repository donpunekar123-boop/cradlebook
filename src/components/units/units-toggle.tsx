"use client";

import { useOptimistic, useTransition } from "react";

import { setUnits } from "@/app/(app)/units-actions";
import type { Units } from "@/lib/units";

import { setClientUnits } from "./units-store";
import { Segmented } from "@/components/feeding/shared";

const OPTIONS: { value: Units; label: string }[] = [
  { value: "METRIC", label: "kg, cm" },
  { value: "IMPERIAL", label: "lb, in" },
];

export function UnitsToggle({ units }: { units: Units; id?: string }) {
  const [value, setOptimistic] = useOptimistic(units);
  const [, start] = useTransition();
  return (
    <Segmented
      label="Units"
      value={value}
      options={OPTIONS}
      className="shrink-0"
      onChange={(v) =>
        start(async () => {
          setOptimistic(v);
          setClientUnits(v);
          await setUnits(v);
        })
      }
    />
  );
}
