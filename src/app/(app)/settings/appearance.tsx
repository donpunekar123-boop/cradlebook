"use client";

import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { spring } from "@/lib/motion";

const OPTIONS = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
const subscribe = () => () => {};

export function Appearance() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const current = mounted ? (theme ?? "system") : null;

  return (
    <div role="radiogroup" aria-label="Appearance" className="flex rounded-full bg-muted p-1">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={current === o.value}
          onClick={() => setTheme(o.value)}
          className="relative rounded-full px-3.5 py-1.5 text-label font-medium text-muted-foreground transition-colors aria-checked:text-foreground"
        >
          {current === o.value && (
            <motion.span layoutId="appearance-pill" transition={spring.snappy} className="absolute inset-0 rounded-full bg-surface shadow-xs" />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
