"use client";

import { Milk } from "lucide-react";

import { dayKey, formatVolume, useNow } from "@/components/feeding/shared";
import type { FeedView } from "@/components/feeding/types";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Rolling, RollingText } from "@/components/motion/rolling";
import { useUnits } from "@/components/units/units-store";

/**
 * A liquid glass chip floating on the hero photo: today's milk so far and the
 * number of feeds, with digits that roll as feeds are logged.
 */
export function TodayGlass({ feeds }: { feeds: FeedView[] }) {
  const units = useUnits();
  const now = useNow();
  if (!now) return null;
  const today = feeds.filter((f) => dayKey(new Date(f.at)) === dayKey(new Date(now)));
  if (today.length === 0) return null;
  const volume = today.reduce((s, f) => s + (f.amountMl ?? 0), 0);
  return (
    <GlassSurface
      liquid
      className="absolute top-4 right-5 flex lg:top-auto lg:bottom-4 items-center gap-2.5 rounded-full py-2 pr-4 pl-3 text-sm text-foreground tabular-nums sm:right-4"
    >
      <Milk className="size-4 text-muted-foreground" strokeWidth={1.5} />
      <span className="sr-only">Today: </span>
      {volume > 0 && (
        <>
          <RollingText text={formatVolume(volume, units)} className="font-medium" />
          <span aria-hidden className="text-border">
            /
          </span>
        </>
      )}
      <span>
        <Rolling value={today.length} /> {today.length === 1 ? "feed" : "feeds"} today
      </span>
    </GlassSurface>
  );
}
