/**
 * Wall-clock maths in a named time zone (the family's zone, see DEFAULT_TZ) with nothing but
 * Intl, so reminders fire at "17:00 her time" on a server that runs in UTC.
 * Pure functions; scripts/check-reminders.mts tests them.
 */

export type LocalDate = { y: number; m: number; d: number };
export type LocalParts = LocalDate & { h: number; min: number; weekday: number };

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      weekday: "short",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function isValidTimeZone(tz: string) {
  try {
    fmt(tz);
    return true;
  } catch {
    return false;
  }
}

/** The wall-clock date and time of an instant in `tz`. */
export function localParts(at: Date, tz: string): LocalParts {
  const p = Object.fromEntries(fmt(tz).formatToParts(at).map((x) => [x.type, x.value]));
  return {
    y: Number(p.year),
    m: Number(p.month),
    d: Number(p.day),
    h: Number(p.hour) % 24,
    min: Number(p.minute),
    weekday: WEEKDAYS.indexOf(p.weekday),
  };
}

/** Offset of `tz` from UTC at an instant, in ms. */
function offsetMs(at: Date, tz: string) {
  const p = localParts(at, tz);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, at.getUTCSeconds(), at.getUTCMilliseconds());
  return asUtc - at.getTime();
}

/** The instant when the wall clock in `tz` reads the given date and time. */
export function zonedToUtc(date: LocalDate, hh: number, mm: number, tz: string): Date {
  const guess = Date.UTC(date.y, date.m - 1, date.d, hh, mm);
  const first = guess - offsetMs(new Date(guess), tz);
  const second = guess - offsetMs(new Date(first), tz);
  return new Date(second);
}

/** "HH:mm" → [h, m], or null. */
export function parseHm(s: string | null | undefined): [number, number] | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s ?? "");
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export function addDays(date: LocalDate, n: number): LocalDate {
  const t = new Date(Date.UTC(date.y, date.m - 1, date.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export const dateKey = (d: LocalDate) => `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;

const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** True when the wall clock in `tz` is inside [start, end), wrapping midnight (22:00 → 07:00). */
export function inQuietHours(at: Date, tz: string, start: string, end: string) {
  const s = parseHm(start);
  const e = parseHm(end);
  if (!s || !e) return false;
  const p = localParts(at, tz);
  const now = p.h * 60 + p.min;
  const a = s[0] * 60 + s[1];
  const b = e[0] * 60 + e[1];
  if (a === b) return false;
  return a < b ? now >= a && now < b : now >= a || now < b;
}

export type Schedule = {
  scheduleType: "ONCE" | "DAILY" | "WEEKLY" | "MONTHLY" | "INTERVAL_DAYS" | "FEED_GAP_HOURS";
  timeOfDay: string | null;
  intervalValue: number | null;
  timezone: string;
  /** The current slot: WEEKLY keeps its weekday, INTERVAL_DAYS counts from its date. */
  nextTriggerAt: Date;
};

/**
 * The first occurrence strictly after `after`, or null when the schedule
 * doesn't repeat by the clock (ONCE, and FEED_GAP_HOURS which follows feeds).
 * `birthDay` is her day of the month, for MONTHLY.
 */
export function nextOccurrence(r: Schedule, after: Date, birthDay = 1): Date | null {
  const [hh, mm] = parseHm(r.timeOfDay) ?? [9, 0];
  const tz = r.timezone;
  const at = (d: LocalDate) => zonedToUtc(d, hh, mm, tz);
  const today = localParts(after, tz);

  switch (r.scheduleType) {
    case "DAILY": {
      for (let i = 0; i < 3; i++) {
        const t = at(addDays(today, i));
        if (t > after) return t;
      }
      return null;
    }
    case "WEEKLY": {
      const weekday = localParts(r.nextTriggerAt, tz).weekday;
      for (let i = 0; i < 15; i++) {
        const d = addDays(today, i);
        const t = at(d);
        if (new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay() === weekday && t > after) return t;
      }
      return null;
    }
    case "MONTHLY": {
      for (let i = 0; i < 3; i++) {
        const mIdx = today.m - 1 + i;
        const y = today.y + Math.floor(mIdx / 12);
        const m = (mIdx % 12) + 1;
        const t = at({ y, m, d: Math.min(birthDay, daysInMonth(y, m)) });
        if (t > after) return t;
      }
      return null;
    }
    case "INTERVAL_DAYS": {
      const n = Math.max(1, r.intervalValue ?? 14);
      let d = localParts(r.nextTriggerAt, tz) as LocalDate;
      d = { y: d.y, m: d.m, d: d.d };
      for (let i = 0; i < 1000; i++) {
        const t = at(d);
        if (t > after) return t;
        d = addDays(d, n);
      }
      return null;
    }
    default:
      return null;
  }
}
