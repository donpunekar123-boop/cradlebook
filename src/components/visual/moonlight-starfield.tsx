"use client";

import { Asset3D } from "@/components/visual/asset-3d";
import { cn } from "@/lib/utils";

import { useDarkTheme, useNightHour } from "./night";

/** A fixed, seeded scatter so the sky is the same on every render. */
const STARS = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: 22 }, () => ({
    x: rnd() * 100,
    y: rnd() * 100,
    size: 1.5 + rnd() * 1.5,
    lo: 0.15 + rnd() * 0.1,
    hi: 0.3 + rnd() * 0.15,
    dur: 5 + rnd() * 6,
    delay: -rnd() * 10,
  }));
})();

/**
 * Faint, slowly twinkling stars behind everything, in dark mode or between
 * 8 PM and 5:30 AM for night feeds. Never interactive; still for reduced motion.
 */
export function MoonlightStarfield() {
  const dark = useDarkTheme();
  const night = useNightHour();
  if (!dark && !night) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden">
      {STARS.map((s, i) => (
        <span
          key={i}
          className="twinkle absolute rounded-full bg-star"
          style={
            {
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              opacity: s.lo,
              "--lo": s.lo,
              "--hi": s.hi,
              "--dur": `${s.dur}s`,
              "--delay": `${s.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** The crescent moon beside the wordmark, only at night. */
export function NightMoon({ className }: { className?: string }) {
  const night = useNightHour();
  if (!night) return null;
  return <Asset3D name="crescent-moon" size={24} alt="Night" className={cn("inline-block", className)} />;
}
