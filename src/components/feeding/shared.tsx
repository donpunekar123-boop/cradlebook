"use client";

import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

import { ML_PER_OZ, type Source } from "@/data/feeding-guide";
import type { Units } from "@/lib/units";
import { haptic } from "@/lib/haptics";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

// ───────────── Live clock ─────────────

const clock = { now: 0, listeners: new Set<() => void>(), timer: 0 as unknown as ReturnType<typeof setInterval> };
function subscribeClock(l: () => void) {
  clock.listeners.add(l);
  if (clock.listeners.size === 1) {
    clock.now = Date.now();
    clock.timer = setInterval(() => {
      clock.now = Date.now();
      clock.listeners.forEach((f) => f());
    }, 1000);
  }
  return () => {
    clock.listeners.delete(l);
    if (!clock.listeners.size) clearInterval(clock.timer);
  };
}

/**
 * Milliseconds since epoch, rounded down to `step` (a minute unless asked for
 * seconds); null during server render. The shared clock ticks every second, but
 * a component only re-renders when its rounded value changes, so a list of feed
 * times is not redrawn sixty times a minute (which made taps wait).
 */
export function useNow(step = 60_000): number | null {
  return useSyncExternalStore(
    subscribeClock,
    () => Math.floor((clock.now || (clock.now = Date.now())) / step) * step,
    () => null,
  );
}

// ───────────── Formatting ─────────────

const trim = (n: number, dp: number) => n.toFixed(dp).replace(/\.?0+$/, "");

export const mlToDisplay = (ml: number, units: Units) => (units === "METRIC" ? Math.round(ml) : Number(trim(ml / ML_PER_OZ, 1)));
export const displayToMl = (v: number, units: Units) => (units === "METRIC" ? v : v * ML_PER_OZ);
export const volumeUnit = (units: Units) => (units === "METRIC" ? "ml" : "oz");
export const formatVolume = (ml: number, units: Units) => `${mlToDisplay(ml, units)} ${volumeUnit(units)}`;

/** "2 h 14 min", "45 min", "Just now". */
export function formatSince(ms: number) {
  const min = Math.max(0, Math.floor(ms / 60_000));
  if (min < 1) return "Just now";
  const h = Math.floor(min / 60);
  const m = min % 60;
  // No-break spaces keep each number with its unit when the value wraps.
  if (!h) return `${m}\u00a0min`;
  if (h >= 48) return `${Math.floor(h / 24)}\u00a0days`;
  return m ? `${h}\u00a0h ${m}\u00a0min` : `${h}\u00a0h`;
}

export const timeOf = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "2026-12-04T09:30" in local time, for datetime-local inputs. */
export function localInputValue(d = new Date()) {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
}

// ───────────── Segmented control ─────────────

/**
 * Radio-group keyboard behaviour (WAI-ARIA): Tab enters the group once, on the
 * chosen option; the arrow keys, Home and End move the choice.
 */
export function roving<T extends string>(e: KeyboardEvent<HTMLElement>, options: readonly { value: T }[], current: T | null, pick: (v: T) => void) {
  const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  const n = options.length;
  const at = Math.max(0, options.findIndex((o) => o.value === current));
  const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : e.key in keys ? (at + keys[e.key] + n) % n : -1;
  if (next < 0) return;
  e.preventDefault();
  pick(options[next].value);
  const radios = e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
  radios[next]?.focus();
}

/**
 * The one pill style for every set of choices in the app: a muted track with a
 * sliding glass pill on the chosen option, 40px tall, small text. Segmented,
 * Chips and SegmentedLinks all share it so tabs, filters and form choices
 * look and feel the same (each change also gives a faint haptic tick).
 */
const TRACK = "rounded-full bg-muted p-1";
const ITEM =
  "press tap-y relative h-10 rounded-full px-3.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-checked:text-foreground aria-[current=page]:text-foreground";

function Pill({ id }: { id: string }) {
  return <motion.span layoutId={id} transition={spring.press} className="glass-pill absolute inset-0 rounded-full" />;
}

/** One row of options that share the width (tabs, two or three choices). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T | null;
  onChange: (v: T) => void;
  options: readonly { value: T; label: ReactNode }[];
  label: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => roving(e, options, value, onChange)}
      className={cn("flex", TRACK, className)}
    >
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value || (value == null && i === 0) ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={cn(ITEM, "flex-1")}
        >
          {value === o.value && <Pill id={id} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Longer option lists (single choice): the same pills, wrapping onto more lines. */
export function Chips<T extends string>({
  value,
  onChange,
  options,
  label,
  allowNone,
}: {
  value: T | null;
  onChange: (v: T | null) => void;
  options: readonly { value: T; label: ReactNode }[];
  label: string;
  allowNone?: boolean;
}) {
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => roving(e, options, value, onChange)}
      className="flex w-fit max-w-full flex-wrap gap-y-1 rounded-[1.5rem] bg-muted p-1"
    >
      {options.map((o, i) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (value == null && i === 0) ? 0 : -1}
            onClick={() => onChange(on && allowNone ? null : o.value)}
            className={ITEM}
          >
            {on && <Pill id={id} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Page filters that live in the address (Health, Photos): the same pills as
 * links, in a row that scrolls sideways when it is wider than the screen.
 */
export function SegmentedLinks({ label, options }: { label: string; options: readonly { href: string; label: string; active: boolean }[] }) {
  const id = useId();
  const active = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    active.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, []);
  return (
    <nav aria-label={label} className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" data-lenis-prevent>
      <ul className={cn("flex w-max", TRACK)}>
        {options.map((o) => (
          <li key={o.href}>
            <Link
              ref={o.active ? active : undefined}
              href={o.href}
              scroll={false}
              aria-current={o.active ? "page" : undefined}
              onClick={() => !o.active && haptic("selection")}
              className={cn(ITEM, "flex items-center")}
            >
              {o.active && <Pill id={id} />}
              <span className="relative">{o.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ───────────── When ─────────────

/** "Just now", or a chosen local time. Returns the instant as ISO on demand. */
export function useWhen() {
  const [custom, setCustom] = useState<string | null>(null);
  return {
    custom,
    setCustom,
    iso: () => (custom ? new Date(custom).toISOString() : new Date().toISOString()),
    reset: () => setCustom(null),
  };
}

export function WhenPicker({ when, id }: { when: ReturnType<typeof useWhen>; id: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented
        label="When"
        value={when.custom === null ? "now" : "earlier"}
        onChange={(v) => when.setCustom(v === "now" ? null : localInputValue(new Date(Date.now() - 15 * 60_000)))}
        options={[
          { value: "now", label: "Just now" },
          { value: "earlier", label: "Earlier" },
        ]}
      />
      {when.custom !== null && (
        <input
          id={id}
          type="datetime-local"
          aria-label="Time"
          value={when.custom}
          max={localInputValue()}
          onChange={(e) => when.setCustom(e.target.value || localInputValue())}
          className="h-10 rounded-lg border border-input bg-surface px-3 text-sm tabular-nums"
        />
      )}
    </div>
  );
}

// ───────────── Sources ─────────────

export function SourceBadge({ source, sourceUrl, className }: Source & { className?: string }) {
  return (
    <a
      href={sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "tap-y relative inline-flex items-center gap-1 text-[0.75rem] leading-5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline",
        className,
      )}
    >
      {source}
      <ArrowUpRight className="size-3" strokeWidth={1.5} aria-hidden />
    </a>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="font-serif text-title">{children}</h2>
      {aside}
    </div>
  );
}
