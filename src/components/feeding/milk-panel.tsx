"use client";

import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { toast } from "@/lib/toast";

import { removeMilkFeed } from "@/app/(app)/feeding/actions";
import { useUnits } from "@/components/units/units-store";
import { cn } from "@/lib/utils";

import { BottleLogger } from "./bottle-logger";
import { bottleGoal, DAILY_CEILING_ML, MilkBottle } from "./milk-bottle";
import { NursingTimer, type LastSide } from "./nursing-timer";
import { dayKey, formatSince, formatVolume, mlToDisplay, SectionTitle, Segmented, timeOf, useNow, volumeUnit } from "./shared";
import { MILK_LABEL, type FeedView } from "./types";
import { usePronouns } from "@/components/profile/pronouns-context";
import { Rolling, RollingText } from "@/components/motion/rolling";
import { useSubmitTransition } from "@/lib/use-submit-guard";

export function MilkPanel({ feeds, lastSide }: { feeds: FeedView[]; lastSide: LastSide | null }) {
  const [mode, setMode] = useState<"bottle" | "nursing">("bottle");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <MilkToday feeds={feeds} />

      <section aria-label="Log a feed" className="grid gap-5">
        <Segmented
          label="Feed"
          value={mode}
          onChange={setMode}
         
          options={[
            { value: "bottle", label: "Bottle" },
            { value: "nursing", label: "Nursing" },
          ]}
        />
        {mode === "bottle" ? <BottleLogger /> : <NursingTimer lastSide={lastSide} />}
      </section>

      <MilkWeek feeds={feeds} />
      <RecentFeeds feeds={feeds} />
    </div>
  );
}

/** Today's totals in the parent's own time zone, and a live "since last feed". */
function MilkToday({ feeds }: { feeds: FeedView[] }) {
  const pro = usePronouns();
  const units = useUnits();
  const now = useNow();
  const today = now ? dayKey(new Date(now)) : null;
  const todays = today ? feeds.filter((f) => dayKey(new Date(f.at)) === today) : [];
  const volume = todays.reduce((s, f) => s + (f.amountMl ?? 0), 0);
  const nursingMin = todays.reduce((s, f) => s + (f.type.startsWith("BREAST_") ? (f.minutes ?? 0) : 0), 0);
  const last = feeds[0];

  const goal = today ? bottleGoal(feeds, today, (iso) => dayKey(new Date(iso))) : 0;
  const fill = goal ? volume / goal : 0;
  const usual = goal === DAILY_CEILING_ML ? `${formatVolume(goal, units)}, the AAP daily upper limit` : `${pro.their} usual ${formatVolume(goal, units)} a day`;

  const stat = "font-serif text-[1.625rem] leading-tight whitespace-nowrap tabular-nums sm:text-headline";
  return (
    <section aria-label="Today" className="grid grid-cols-[minmax(0,1fr)] border-y border-hairline sm:flex sm:items-center sm:gap-6">
      <div className="flex items-center gap-4 border-b border-hairline py-4 sm:border-0 sm:py-2">
        <MilkBottle
          fill={fill}
          bump={todays.length}
          label={now ? `${formatVolume(volume, units)} by bottle today, ${Math.round(fill * 100)} percent of ${usual}` : "Today's bottle"}
          className="h-24 w-14 shrink-0 sm:h-32 sm:w-[4.5rem]"
        />
        <p className="text-sm text-muted-foreground tabular-nums sm:hidden" aria-hidden>
          {now ? (
            <>
              <Rolling value={Math.round(fill * 100)} suffix="%" className="font-serif text-title text-foreground" /> of {usual}
            </>
          ) : null}
        </p>
      </div>
      <dl className="grid min-w-0 flex-1 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.8fr)] divide-x divide-hairline py-5">
        <div className="pr-3">
          <dt className="text-label text-muted-foreground">Since last feed</dt>
          {/* A long gap ("10 h 35 min") wraps between its units instead of running into Today. */}
          <dd className={cn(stat, "mt-1 whitespace-normal")} aria-live="off">
            {last && now ? formatSince(now - new Date(last.at).getTime()) : "–"}
          </dd>
        </div>
        <div className="px-3">
          <dt className="text-label text-muted-foreground">Today</dt>
          <dd className={cn(stat, "mt-1")}>{now ? <RollingText text={formatVolume(volume, units)} /> : "–"}</dd>
          {nursingMin > 0 && <dd className="text-label text-muted-foreground">+ {nursingMin} min nursing</dd>}
        </div>
        <div className="pl-3">
          <dt className="text-label text-muted-foreground">Feeds today</dt>
          <dd className={cn(stat, "mt-1")}>{now ? <Rolling value={todays.length} /> : "–"}</dd>
        </div>
      </dl>
    </section>
  );
}

type DayRow = { key: string; label: string; long: string; value: number; ml: number; feeds: number };

function Readout({ active, payload, unit }: TooltipContentProps<number, string> & { unit: string }) {
  const row = payload?.[0]?.payload as DayRow | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-border/70 bg-surface/75 px-3 py-2 text-label shadow-md backdrop-blur-md tabular-nums">
      <p className="text-muted-foreground">{row.long}</p>
      <p className="mt-1 font-medium text-foreground">
        {row.value} {unit}
      </p>
      <p className="text-muted-foreground">{row.feeds === 1 ? "1 feed" : `${row.feeds} feeds`}</p>
    </div>
  );
}

function MilkWeek({ feeds }: { feeds: FeedView[] }) {
  const units = useUnits();
  const now = useNow();
  const day = now ? dayKey(new Date(now)) : null;
  const unit = volumeUnit(units);

  const rows = useMemo<DayRow[]>(() => {
    if (!day) return [];
    const [y, m, d] = day.split("-").map(Number);
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(y, m - 1, d - 6 + i);
      const key = dayKey(date);
      const of = feeds.filter((f) => dayKey(new Date(f.at)) === key);
      const ml = of.reduce((s, f) => s + (f.amountMl ?? 0), 0);
      return {
        key,
        label: i === 6 ? "Today" : new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(date),
        long: new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short" }).format(date),
        value: mlToDisplay(ml, units),
        ml,
        feeds: of.length,
      };
    });
  }, [feeds, day, units]);

  const any = rows.some((r) => r.ml > 0);
  return (
    <section aria-labelledby="milk-week">
      <SectionTitle>
        <span id="milk-week">Bottle milk, last 7 days</span>
      </SectionTitle>
      {rows.length === 0 ? (
        <div className="h-52" />
      ) : !any ? (
        <p className="border-t border-hairline pt-6 text-sm text-muted-foreground">No bottles logged this week.</p>
      ) : (
        <>
          <div className="h-52" role="img" aria-label={rows.map((r) => `${r.long}: ${r.value} ${unit}`).join(". ")}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 0, bottom: 0, left: -12 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="var(--hairline)" strokeDasharray="3 4" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: "var(--border)" }}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickMargin={8}
                  interval={0}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  width={44}
                  tickCount={4}
                />
                <Bar dataKey="value" fill="var(--lavender)" radius={[6, 6, 2, 2]} isAnimationActive={false} />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                  content={(p) => <Readout {...(p as TooltipContentProps<number, string>)} unit={unit} />}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}

function RecentFeeds({ feeds }: { feeds: FeedView[] }) {
  const units = useUnits();
  const [shown, setShown] = useState(8);
  const [pending, start] = useSubmitTransition();
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!feeds.length) return null;

  return (
    <section aria-labelledby="recent-feeds">
      <SectionTitle>
        <span id="recent-feeds">Recent</span>
      </SectionTitle>
      <ul className="divide-y divide-hairline border-t border-hairline">
        {feeds.slice(0, shown).map((f) => (
          <li key={f.id} className="flex items-center gap-4 py-3">
            <time dateTime={f.at} className="w-28 shrink-0 text-sm tabular-nums">
              <FeedDay iso={f.at} />
            </time>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">
                {f.amountMl != null ? formatVolume(f.amountMl, units) : f.minutes ? `${f.minutes} min` : null}
                <span className="text-muted-foreground">
                  {f.amountMl != null || f.minutes ? " · " : ""}
                  {MILK_LABEL[f.type]}
                </span>
              </p>
              {f.notes && <p className="truncate text-label text-muted-foreground">{f.notes}</p>}
            </div>
            <span className="text-label text-muted-foreground">{f.by}</span>
            <button
              type="button"
              disabled={pending}
              onBlur={() => setConfirm(null)}
              onClick={() => {
                if (confirm !== f.id) return setConfirm(f.id);
                start(async () => {
                  const r = await removeMilkFeed(f.id);
                  if (!r.ok) toast.error("Couldn't delete that feed");
                  setConfirm(null);
                });
              }}
              aria-label={confirm === f.id ? "Tap again to delete" : "Delete feed"}
              className={cn(
                "tap relative -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted",
                confirm === f.id && "text-destructive",
              )}
            >
              <Trash2 className="size-4" strokeWidth={1.5} />
            </button>
          </li>
        ))}
      </ul>
      {feeds.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + 20)}
          className="mt-4 text-sm text-link underline-offset-4 hover:underline"
        >
          Show more
        </button>
      )}
    </section>
  );
}

/** "Today 14:05", "Tue 09:30". */
function FeedDay({ iso }: { iso: string }) {
  const now = useNow();
  if (!now) return null;
  const d = new Date(iso);
  const today = dayKey(new Date(now)) === dayKey(d);
  const yesterday = dayKey(new Date(now - 86_400_000)) === dayKey(d);
  const day = today ? "Today" : yesterday ? "Yesterday" : new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(d);
  return (
    <>
      <span className="text-muted-foreground">{day}</span> {timeOf(iso)}
    </>
  );
}
