"use client";

import { useMemo } from "react";

import { GlassSurface } from "@/components/glass/glass-surface";
import { Asset3D } from "@/components/visual/asset-3d";
import { ACTIVITY_BY_ID } from "@/data/play-activities";

import { dayKey } from "@/components/feeding/shared";
import { enjoymentLabel, type SessionView } from "./types";

const dayTitle = (key: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${key}T12:00:00`));
const time = (iso: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** A warm journal of play: what lit her up, and who was there. */
export function Passport({ sessions }: { sessions: SessionView[] }) {
  // The latest cue for each game, newest first: the small things both parents should repeat.
  const cues = useMemo(() => {
    const seen = new Set<string>();
    const out: { cue: string; by: string; title: string }[] = [];
    for (const s of sessions) {
      if (!s.everydayCue) continue;
      const k = s.everydayCue.trim().toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ cue: s.everydayCue, by: s.by, title: ACTIVITY_BY_ID.get(s.activityId)?.title ?? "Play" });
      if (out.length === 5) break;
    }
    return out;
  }, [sessions]);

  const days = useMemo(() => {
    const map = new Map<string, SessionView[]>();
    for (const s of sessions) {
      const k = dayKey(new Date(s.at));
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return [...map.entries()];
  }, [sessions]);

  if (!sessions.length) {
    return <p className="border-t border-hairline pt-6 text-sm text-muted-foreground">No play logged yet. Tap Played today on an idea to start the passport.</p>;
  }

  return (
    <div className="grid gap-10">
      {cues.length > 0 && (
        <GlassSurface strong className="rounded-3xl p-5">
          <div className="mb-3 flex items-center gap-3">
            <Asset3D name="sparkles" size={32} />
            <h2 className="font-serif text-title">Everyday cues to repeat</h2>
          </div>
          <ul className="divide-y divide-hairline">
            {cues.map((c) => (
              <li key={c.cue} className="flex items-baseline justify-between gap-4 py-2.5">
                <span className="min-w-0">
                  <span className="block">{c.cue}</span>
                  <span className="text-label text-muted-foreground">{c.title}</span>
                </span>
                <span className="shrink-0 text-label text-muted-foreground">{c.by}</span>
              </li>
            ))}
          </ul>
        </GlassSurface>
      )}

      <div className="grid gap-8">
        {days.map(([key, list]) => (
          <section key={key} className="border-t border-hairline pt-5">
            <h2 className="mb-3 font-serif text-lg">{dayTitle(key)}</h2>
            <ul className="grid gap-4">
              {list.map((s) => {
                const a = ACTIVITY_BY_ID.get(s.activityId);
                return (
                  <li key={s.id} className="flex gap-3">
                    {a && <Asset3D name={a.asset} size={36} className="mt-0.5" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-4">
                        <p className="min-w-0 truncate">{a?.title ?? "Play"}</p>
                        <span className="shrink-0 text-label text-muted-foreground tabular-nums">
                          {time(s.at)} · {s.by}
                        </span>
                      </div>
                      <p className="text-label text-muted-foreground">{enjoymentLabel(s.enjoyment)}</p>
                      {s.whatLitHerUp && <p className="mt-1.5 font-serif text-[1.0625rem] italic leading-snug">&ldquo;{s.whatLitHerUp}&rdquo;</p>}
                      {s.everydayCue && <p className="mt-1 text-sm text-muted-foreground">Repeat: {s.everydayCue}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
