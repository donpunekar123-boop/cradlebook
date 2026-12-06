import cdc from "@/data/vaccine-schedules/cdc.json";
import iap from "@/data/vaccine-schedules/iap.json";
import who from "@/data/vaccine-schedules/who.json";

export type ScheduleKey = "WHO" | "IAP" | "CDC";
export type ScheduleDose = { code: string; name: string; dose: string; at: string; window?: string };
export type Schedule = {
  key: ScheduleKey;
  name: string;
  title: string;
  source: string;
  sourceUrl: string;
  asOf: string;
  note?: string;
  doses: ScheduleDose[];
};

const SCHEDULES: Record<ScheduleKey, Schedule> = {
  WHO: who as Schedule,
  IAP: iap as Schedule,
  CDC: cdc as Schedule,
};

export function getSchedule(key: string): Schedule | null {
  return key in SCHEDULES ? SCHEDULES[key as ScheduleKey] : null;
}

type Offset = { years: number; months: number; weeks: number; days: number };

/** "0d", "6w", "9m", "4y", "9y6m" → calendar offset. */
export function parseAt(at: string): Offset {
  const o: Offset = { years: 0, months: 0, weeks: 0, days: 0 };
  const re = /(\d+)([ymwd])/g;
  let m: RegExpExecArray | null;
  let matched = "";
  while ((m = re.exec(at))) {
    matched += m[0];
    const n = Number(m[1]);
    if (m[2] === "y") o.years = n;
    else if (m[2] === "m") o.months = n;
    else if (m[2] === "w") o.weeks = n;
    else o.days = n;
  }
  if (!at || matched !== at) throw new Error(`Bad schedule age "${at}"`);
  return o;
}

/** Due date by calendar arithmetic from a UTC-midnight date of birth (clamps the 31st to month end). */
export function dueDate(dob: Date, at: string): Date {
  const o = parseAt(at);
  const y = dob.getUTCFullYear() + o.years;
  const mo = dob.getUTCMonth() + o.months;
  const lastDay = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(y, mo, Math.min(dob.getUTCDate(), lastDay)));
  d.setUTCDate(d.getUTCDate() + o.weeks * 7 + o.days);
  return d;
}

export function offsetDays(at: string): number {
  const o = parseAt(at);
  return Math.round(o.years * 365.25 + o.months * 30.4375 + o.weeks * 7 + o.days);
}

/** "Birth", "6 weeks", "9 months", "4 years", "9½ years". */
export function ageLabel(at: string): string {
  const o = parseAt(at);
  if (!o.years && !o.months && !o.weeks && !o.days) return "Birth";
  if (o.years && o.months === 6 && !o.weeks) return `${o.years}½ years`;
  if (o.years && !o.months) return `${o.years} year${o.years === 1 ? "" : "s"}`;
  const months = o.years * 12 + o.months;
  if (months) return `${months} month${months === 1 ? "" : "s"}`;
  if (o.weeks) return `${o.weeks} weeks`;
  return `${o.days} days`;
}

export type DoseState = "given" | "skipped" | "overdue" | "due" | "upcoming";

/** "Due" covers two weeks ahead to a month past the date; after that it is overdue. */
export function doseState(status: "UPCOMING" | "COMPLETED" | "SKIPPED", due: Date, today: Date): DoseState {
  if (status === "COMPLETED") return "given";
  if (status === "SKIPPED") return "skipped";
  const days = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  if (days < -30) return "overdue";
  if (days <= 14) return "due";
  return "upcoming";
}

/** Today at UTC midnight, matching the date-only columns. */
export function utcToday(now = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}
