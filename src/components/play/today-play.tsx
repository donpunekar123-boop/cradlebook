"use client";

import { Check, ChevronDown, Clock3, Shuffle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

import { dayKey, SourceBadge } from "@/components/feeding/shared";
import { GlassSurface } from "@/components/glass/glass-surface";
import { TactileButton } from "@/components/glass/tactile";
import { Asset3D } from "@/components/visual/asset-3d";
import { transitionsFor } from "@/data/dev-transitions";
import { BRACKET_LABEL, activitiesFor, bracketFor, pickForDay, type PlayActivity } from "@/data/play-activities";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { LogPlaySheet } from "./log-play-sheet";
import { monthsOld, PillarBadge, useLocalDay } from "./shared";
import type { ParentLabel, SessionView } from "./types";

/** Today's three ideas, the same on both phones, plus a shuffle per card. */
export function useTodaysPlay(dob: string, recentIds: string[], sessions: SessionView[], count = 3) {
  const day = useLocalDay();
  // Only plays before today steer the choice, so a card played today stays put.
  const recent = useMemo(() => {
    if (!day) return recentIds;
    const today = new Set(sessions.filter((s) => dayKey(new Date(s.at)) === day).map((s) => s.activityId));
    const earlier = new Set(sessions.filter((s) => dayKey(new Date(s.at)) !== day).map((s) => s.activityId));
    return recentIds.filter((id) => !today.has(id) || earlier.has(id));
  }, [recentIds, sessions, day]);
  const [skipped, setSkipped] = useState<{ day: string; ids: string[] }>({ day: "", ids: [] });
  const months = day ? monthsOld(dob, day) : null;
  const bracket = months == null ? null : bracketFor(months);
  const skip = useMemo(() => (skipped.day === day ? skipped.ids : []), [skipped, day]);
  const picks = useMemo(() => {
    if (!day || !bracket) return [];
    const pool = activitiesFor(bracket).length;
    // Once every idea has been shuffled past, start the round again.
    const s = skip.length > pool - count ? skip.slice(-(pool - count)) : skip;
    return pickForDay(bracket, day, new Set(recent), count, s);
  }, [day, bracket, recent, count, skip]);
  const shuffle = (id: string) => setSkipped({ day: day ?? "", ids: [...skip, id] });
  return { day, months, bracket, picks, shuffle };
}

export function ActivityCard({
  activity,
  playedBy,
  onPlayed,
  onShuffle,
  compact,
}: {
  activity: PlayActivity;
  playedBy: ParentLabel | null;
  onPlayed: () => void;
  onShuffle?: () => void;
  compact?: boolean;
}) {
  return (
    <GlassSurface strong className="rounded-3xl p-5">
      <div className="flex items-start gap-4">
        <Asset3D name={activity.asset} size={compact ? 40 : 52} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg leading-snug">{activity.title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-label text-muted-foreground">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock3 className="size-3.5" strokeWidth={1.5} aria-hidden />
              {activity.minutes} min
            </span>
            <PillarBadge pillar={activity.pillar} />
          </div>
        </div>
        {onShuffle && (
          <TactileButton
            aria-label={`Another idea instead of ${activity.title}`}
            onClick={onShuffle}
            className="-mt-1.5 -mr-1.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          >
            <Shuffle className="size-[18px]" strokeWidth={1.5} />
          </TactileButton>
        )}
      </div>

      {!compact && (
        <ol className="mt-4 grid list-decimal gap-1.5 pl-5 text-sm marker:text-muted-foreground">
          {activity.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        {compact ? (
          <p className="min-w-0 text-sm text-muted-foreground">{activity.why}</p>
        ) : (
          <SourceBadge source={activity.source} sourceUrl={activity.sourceUrl} />
        )}
        {playedBy ? (
          <span className="inline-flex h-10 shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
            <Check className="size-4 text-sage" strokeWidth={1.75} />
            Played · {playedBy}
          </span>
        ) : (
          <TactileButton onClick={onPlayed} className="h-11 shrink-0 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">
            Played today
          </TactileButton>
        )}
      </div>
    </GlassSurface>
  );
}

/** Who played it today, from the logged sessions, in local time. */
export function playedTodayBy(sessions: SessionView[], day: string | null) {
  const map = new Map<string, ParentLabel>();
  if (!day) return map;
  for (const s of sessions) if (dayKey(new Date(s.at)) === day && !map.has(s.activityId)) map.set(s.activityId, s.by);
  return map;
}

export function TodayPlay({ dob, recent, sessions, me }: { dob: string; recent: string[]; sessions: SessionView[]; me: ParentLabel }) {
  const { day, months, bracket, picks, shuffle } = useTodaysPlay(dob, recent, sessions);
  const [logging, setLogging] = useState<PlayActivity | null>(null);
  const played = useMemo(() => playedTodayBy(sessions, day), [sessions, day]);
  if (!day || !bracket || months == null) return <div className="min-h-96" />;

  return (
    <div className="grid gap-10">
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-title">Today&rsquo;s play</h2>
          <span className="text-label text-muted-foreground">{BRACKET_LABEL[bracket]}</span>
        </div>
        <ul className="grid gap-4 lg:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {picks.map((x) => (
              <motion.li
                key={x.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={spring.gentle}
              >
                <ActivityCard activity={x} playedBy={played.get(x.id) ?? null} onPlayed={() => setLogging(x)} onShuffle={() => shuffle(x.id)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <p className="mt-4 text-label text-muted-foreground">Read it, put the phone away, and play.</p>
      </section>

      <Transitions months={months} />

      <LogPlaySheet activity={logging} me={me} onClose={() => setLogging(null)} />
    </div>
  );
}

function Transitions({ months }: { months: number }) {
  const [open, setOpen] = useState(false);
  const t = transitionsFor(months);
  if (!t) return null;
  return (
    <section className="border-t border-hairline pt-6">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-full items-center justify-between gap-4 text-left"
      >
        <span className="flex items-center gap-3">
          <Asset3D name="seedling" size={32} />
          <h2 className="font-serif text-title">This month&rsquo;s transitions</h2>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring.snappy} className="text-muted-foreground">
          <ChevronDown className="size-5" strokeWidth={1.5} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring.gentle}
            className="overflow-hidden"
          >
            <ul className={cn("mt-5 divide-y divide-hairline")}>
              {t.items.map((i) => (
                <li key={i.title} className="py-4 first:pt-0">
                  <p className="font-medium">{i.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{i.tip}</p>
                  <SourceBadge source={i.source} sourceUrl={i.sourceUrl} className="mt-1" />
                </li>
              ))}
            </ul>
            <p className="text-label text-muted-foreground">
              Every baby has their own pace. If something worries you, mention it at the next check-up.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
