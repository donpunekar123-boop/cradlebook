"use client";

import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";

import { ML_PER_OZ, type Source } from "@/data/feeding-guide";
import type { Units } from "@/lib/units";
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

/** Milliseconds since epoch, ticking every second; null during server render. */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribeClock,
    () => clock.now || (clock.now = Date.now()),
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
  if (!h) return `${m} min`;
  if (h >= 48) return `${Math.floor(h / 24)} days`;
  return m ? `${h} h ${m} min` : `${h} h`;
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

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
  className,
}: {
  value: T | null;
  onChange: (v: T) => void;
  options: readonly { value: T; label: ReactNode }[];
  label: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex rounded-full bg-muted p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative flex-1 rounded-full font-medium whitespace-nowrap text-muted-foreground transition-colors aria-checked:text-foreground",
            size === "lg" ? "h-10 px-3 text-sm" : "h-8 px-2.5 text-label",
          )}
        >
          {value === o.value && (
            <motion.span layoutId={id} transition={spring.snappy} className="absolute inset-0 rounded-full bg-surface shadow-xs" />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Wrapping chips for longer option lists (single choice). */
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
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(on && allowNone ? null : o.value)}
            className={cn(
              "h-9 rounded-full border px-3.5 text-label font-medium transition-colors",
              on ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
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
        "inline-flex items-center gap-1 text-[0.75rem] leading-5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline",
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
