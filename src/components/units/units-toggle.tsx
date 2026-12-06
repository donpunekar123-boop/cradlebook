"use client";

import { motion } from "motion/react";
import { useOptimistic, useTransition } from "react";

import { setUnits } from "@/app/(app)/units-actions";
import { spring } from "@/lib/motion";
import type { Units } from "@/lib/units";

import { setClientUnits } from "./units-store";

const OPTIONS: { value: Units; label: string }[] = [
  { value: "METRIC", label: "kg, cm" },
  { value: "IMPERIAL", label: "lb, in" },
];

export function UnitsToggle({ units, id = "units" }: { units: Units; id?: string }) {
  const [value, setOptimistic] = useOptimistic(units);
  const [, start] = useTransition();
  return (
    <div role="radiogroup" aria-label="Units" className="flex shrink-0 rounded-full bg-muted p-1">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() =>
            start(async () => {
              setOptimistic(o.value);
              setClientUnits(o.value);
              await setUnits(o.value);
            })
          }
          className="relative rounded-full px-3.5 py-1.5 text-label font-medium whitespace-nowrap text-muted-foreground transition-colors aria-checked:text-foreground"
        >
          {value === o.value && (
            <motion.span layoutId={`${id}-pill`} transition={spring.snappy} className="absolute inset-0 rounded-full bg-surface shadow-xs" />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
