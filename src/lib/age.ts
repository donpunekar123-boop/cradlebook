import { differenceInCalendarDays, differenceInDays } from "date-fns";

export type ExactAge = { years: number; months: number; days: number; totalDays: number };

/**
 * Calendar-accurate age, e.g. { years: 1, months: 4, days: 12 }.
 * Month arithmetic is done by hand so a birthday on the 31st behaves sensibly
 * (borrowing the length of the month *before* `on`, like a human would count).
 */
export function exactAge(dob: Date, on: Date = new Date()): ExactAge {
  let years = on.getFullYear() - dob.getFullYear();
  let months = on.getMonth() - dob.getMonth();
  let days = on.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const daysInPrevMonth = new Date(on.getFullYear(), on.getMonth(), 0).getDate();
    days += daysInPrevMonth;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days, totalDays: Math.max(0, differenceInCalendarDays(on, dob)) };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "1 year, 4 months, 12 days" — omits leading zero units, keeps days. */
export function formatAge({ years, months, days }: ExactAge): string {
  const parts: string[] = [];
  if (years) parts.push(plural(years, "year"));
  if (years || months) parts.push(plural(months, "month"));
  parts.push(plural(days, "day"));
  return parts.join(", ");
}

/** Short label for timelines: "3w", "8mo", "1y 4mo". */
export function shortAge(dob: Date, on: Date): string {
  const a = exactAge(dob, on);
  if (a.totalDays < 28) return `${Math.floor(a.totalDays / 7)}w`;
  if (a.years === 0) return `${a.months}mo`;
  return a.months ? `${a.years}y ${a.months}mo` : `${a.years}y`;
}

export function ageInDays(dob: Date, on: Date): number {
  return differenceInDays(on, dob);
}
