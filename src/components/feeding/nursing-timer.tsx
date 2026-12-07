"use client";

import { Loader2, Pause, Play } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { toast } from "@/lib/toast";

import { logMilkFeed, removeMilkFeed } from "@/app/(app)/feeding/actions";
import { Button } from "@/components/ui/button";
import { loggedToast } from "@/lib/undo-toast";
import { cn } from "@/lib/utils";

import { useNow } from "./shared";
import { useSubmitTransition } from "@/lib/use-submit-guard";

type Side = "LEFT" | "RIGHT";

/**
 * A running nursing session lives only on this phone (localStorage), so it
 * survives the screen locking or the app being closed mid-feed. It holds
 * times, nothing else; the feed is saved to her record on "Done".
 */
type Session = {
  startedAt: number; // first tap
  side: Side | null; // running side, null when paused
  since: number | null; // when the running side started
  ms: Record<Side, number>; // finished time per side
  last?: Side; // the side started most recently
};

const KEY = "cradlebook.nursing";
// The side a two-sided session ended on, which her record can't hold.
const LAST_KEY = "cradlebook.nursing.last";

export type LastSide = { side: Side; at: string };
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Session | null } = { raw: null, value: null };

function read(): Session | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache.value;
  }
  if (raw === cache.raw) return cache.value;
  let value: Session | null = null;
  try {
    value = raw ? (JSON.parse(raw) as Session) : null;
  } catch {}
  cache = { raw, value };
  return value;
}
function write(s: Session | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    cache = { raw: null, value: s };
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}
const useSession = () => useSyncExternalStore(subscribe, read, () => null);

let lastCache: { raw: string | null; value: LastSide | null } = { raw: null, value: null };
function readLast(): LastSide | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (raw !== lastCache.raw) lastCache = { raw, value: raw ? (JSON.parse(raw) as LastSide) : null };
  } catch {}
  return lastCache.value;
}
const useDeviceLast = () => useSyncExternalStore(subscribe, readLast, () => null);

const elapsed = (s: Session, side: Side, now: number) => s.ms[side] + (s.side === side && s.since ? now - s.since : 0);

const clock = (ms: number) => {
  const t = Math.floor(ms / 1000);
  const m = Math.floor(t / 60);
  return `${m}:${String(t % 60).padStart(2, "0")}`;
};

/** Tapping the running side pauses it; the other side switches over. */
function tap(side: Side) {
  const t = Date.now();
  const s = read();
  if (!s) return write({ startedAt: t, side, since: t, ms: { LEFT: 0, RIGHT: 0 }, last: side });
  const ms = { ...s.ms };
  if (s.side && s.since) ms[s.side] += t - s.since;
  write(s.side === side ? { ...s, side: null, since: null, ms } : { ...s, side, since: t, ms, last: side });
}

function summarize(s: Session) {
  const t = Date.now();
  const left = elapsed(s, "LEFT", t);
  const right = elapsed(s, "RIGHT", t);
  const ended: Side = s.side ?? s.last ?? (right > left ? "RIGHT" : "LEFT");
  return {
    ended,
    minutes: Math.max(1, Math.round((left + right) / 60_000)),
    type: left > 0 && right > 0 ? ("BREAST_BOTH" as const) : right > left ? ("BREAST_RIGHT" as const) : ("BREAST_LEFT" as const),
  };
}

export function NursingTimer({ lastSide: fromRecord }: { lastSide: LastSide | null }) {
  const session = useSession();
  const fromDevice = useDeviceLast();
  const lastSide = [fromRecord, fromDevice]
    .filter((x): x is LastSide => Boolean(x))
    .sort((a, b) => b.at.localeCompare(a.at))[0]?.side ?? null;
  const now = useNow(session ? 1000 : 60_000) ?? 0; // seconds only while a timer runs
  const [pending, start] = useSubmitTransition();
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  function finish() {
    const s = read();
    if (!s) return;
    const { minutes, type, ended } = summarize(s);
    start(async () => {
      const r = await logMilkFeed({ timestamp: new Date(s.startedAt).toISOString(), type, durationMinutes: minutes });
      if (!r.ok) return void toast.error(r.error);
      try {
        localStorage.setItem(LAST_KEY, JSON.stringify({ side: ended, at: new Date().toISOString() }));
      } catch {}
      write(null);
      loggedToast(`Logged ${minutes} min nursing · ${r.by}`, () => removeMilkFeed(r.id));
    });
  }

  const running = session?.side ?? null;
  const total = session ? elapsed(session, "LEFT", now) + elapsed(session, "RIGHT", now) : 0;

  return (
    <div className="grid gap-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-medium">Nursing</h3>
        <p className="text-label text-muted-foreground">
          {session ? (
            <span className="text-foreground tabular-nums">{clock(total)}</span>
          ) : lastSide ? (
            <>Last side: {lastSide === "LEFT" ? "Left" : "Right"}</>
          ) : null}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(["LEFT", "RIGHT"] as const).map((side) => {
          const on = running === side;
          const t = session ? elapsed(session, side, now) : 0;
          const suggested = !session && lastSide && lastSide !== side;
          return (
            <button
              key={side}
              type="button"
              onClick={() => tap(side)}
              aria-pressed={on}
              className={cn(
                "flex h-24 flex-col items-center justify-center gap-1 rounded-2xl border transition-colors",
                on ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-surface hover:bg-muted",
                suggested && "border-lavender",
              )}
            >
              <span className="flex items-center gap-1.5 text-sm font-medium">
                {on ? <Pause className="size-4" strokeWidth={1.5} /> : <Play className="size-4" strokeWidth={1.5} />}
                {side === "LEFT" ? "Left" : "Right"}
              </span>
              <span className={cn("text-label tabular-nums", on ? "text-primary-foreground/80" : "text-muted-foreground")}>
                {session ? clock(t) : "Start"}
              </span>
            </button>
          );
        })}
      </div>
      {session && (
        <div className="flex items-center gap-3">
          <Button type="button" onClick={finish} disabled={pending} className="h-11 flex-1 rounded-full">
            {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
            Done
          </Button>
          <Button
            type="button"
            variant="ghost"
            onBlur={() => setConfirmDiscard(false)}
            onClick={() => (confirmDiscard ? (write(null), setConfirmDiscard(false)) : setConfirmDiscard(true))}
            className={cn("h-11 rounded-full", confirmDiscard && "text-destructive")}
          >
            {confirmDiscard ? "Tap again to discard" : "Discard"}
          </Button>
        </div>
      )}
    </div>
  );
}
