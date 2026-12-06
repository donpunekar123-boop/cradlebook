import { exactAge } from "@/lib/age";

/** Date-only columns are stored at UTC midnight; format them in UTC so they never shift a day. */
export function formatDay(d: Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(d);
}

/** Age at a moment, in words a parent would say: "3 weeks", "8 months", "1 year 2 months". */
export function ageAt(dob: Date, on: Date): string {
  const a = exactAge(new Date(dob.getUTCFullYear(), dob.getUTCMonth(), dob.getUTCDate()), new Date(on.getUTCFullYear(), on.getUTCMonth(), on.getUTCDate()));
  if (a.totalDays < 14) return a.totalDays === 1 ? "1 day" : `${a.totalDays} days`;
  if (a.years === 0 && a.months === 0) return `${Math.floor(a.totalDays / 7)} weeks`;
  const y = a.years ? `${a.years} year${a.years === 1 ? "" : "s"}` : "";
  const m = a.months ? `${a.months} month${a.months === 1 ? "" : "s"}` : "";
  return [y, m].filter(Boolean).join(" ") || "newborn";
}

export type TempTone = "normal" | "warm" | "fever" | "high";
/** Child temperature bands (°C): <37.5 normal, <38 warm, <39 fever, ≥39 high. */
export function tempTone(c: number): TempTone {
  if (c >= 39) return "high";
  if (c >= 38) return "fever";
  if (c >= 37.5) return "warm";
  return "normal";
}
