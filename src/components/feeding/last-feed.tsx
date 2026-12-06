"use client";

import { Plus } from "lucide-react";

import { useQuickAdd } from "@/components/shell/quick-add";
import { useUnits } from "@/components/units/units-store";

import { bottleGoal, MilkBottle } from "./milk-bottle";
import { dayKey, formatSince, formatVolume, timeOf, useNow } from "./shared";
import { MILK_LABEL, type FeedView } from "./types";

/** Home: time since her last feed, ticking, and one tap to log the next. */
export function LastFeed({ feeds }: { feeds: FeedView[] }) {
  const { open } = useQuickAdd();
  const units = useUnits();
  const now = useNow();
  const last = feeds[0];
  const today = now ? feeds.filter((f) => dayKey(new Date(f.at)) === dayKey(new Date(now))) : [];
  const volume = today.reduce((s, f) => s + (f.amountMl ?? 0), 0);
  const key = now ? dayKey(new Date(now)) : null;
  const fill = key ? volume / bottleGoal(feeds, key, (iso) => dayKey(new Date(iso))) : 0;

  return (
    <div className="grid gap-4">
      {last ? (
        <div className="flex items-start gap-4">
          <MilkBottle fill={fill} bump={today.length} label={now ? `${formatVolume(volume, units)} by bottle today` : "Today's bottle"} className="h-24 w-14 shrink-0" />
          <div className="min-w-0 flex-1">
              <p className="font-serif text-headline tabular-nums">{now ? `${formatSince(now - new Date(last.at).getTime())}` : " "}</p>
              <p className="text-label text-muted-foreground tabular-nums">
                {now &&
                  [
                    last.amountMl != null ? formatVolume(last.amountMl, units) : last.minutes ? `${last.minutes} min` : null,
                    `${MILK_LABEL[last.type].toLowerCase()} at ${timeOf(last.at)}`,
                  ]
                    .filter(Boolean)
                    .join(", ")
                    .replace(/^./, (c) => c.toUpperCase()) + ` · ${last.by}`}
              </p>
              {now && today.length > 0 && (
                <p className="mt-3 border-t border-hairline pt-3 text-sm tabular-nums">
                  {today.length} {today.length === 1 ? "feed" : "feeds"} today
                  {volume > 0 && <span className="text-muted-foreground"> · {formatVolume(volume, units)} by bottle</span>}
                </p>
              )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No feeds logged yet.</p>
      )}
      <button
        type="button"
        onClick={() => open("feed")}
        className="flex h-11 w-fit items-center gap-2 rounded-full border border-border px-4 text-sm transition-colors hover:bg-muted"
      >
        <Plus className="size-4" strokeWidth={1.5} />
        Log feed
      </button>
    </div>
  );
}
