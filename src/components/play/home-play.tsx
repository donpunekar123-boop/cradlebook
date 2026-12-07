"use client";

import { useMemo, useState } from "react";

import type { PlayActivity } from "@/data/play-activities";

import { LogPlaySheet } from "./log-play-sheet";
import { ActivityCard, playedTodayBy, useTodaysPlay } from "./today-play";
import type { ParentLabel, SessionView } from "./types";

/** The Home card: today's first idea not yet played, the same one /play leads with. */
export function HomePlay({ dob, recent, sessions, me }: { dob: string; recent: string[]; sessions: SessionView[]; me: ParentLabel }) {
  const { day, picks, shuffle } = useTodaysPlay(dob, recent, sessions);
  const [logging, setLogging] = useState<PlayActivity | null>(null);
  const played = useMemo(() => playedTodayBy(sessions, day), [sessions, day]);
  if (!day || !picks.length) return <div className="min-h-40" />;

  const next = picks.find((p) => !played.has(p.id));
  const shown = next ?? picks[0];
  return (
    <>
      <ActivityCard
        compact
        activity={shown}
        playedBy={played.get(shown.id) ?? null}
        onPlayed={() => setLogging(shown)}
        onShuffle={next ? () => shuffle(shown.id) : undefined}
      />
      {!next && <p className="mt-3 text-sm text-muted-foreground">All of today&rsquo;s ideas are played. More tomorrow.</p>}
      <LogPlaySheet activity={logging} me={me} onClose={() => setLogging(null)} />
    </>
  );
}
