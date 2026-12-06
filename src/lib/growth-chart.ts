import "server-only";

import { toDisplay, unitLabel, type Units } from "@/lib/units";
import { curves, PERCENTILES, percentileLabel, valueAt, WHO_MAX_DAY, zScore, type Indicator, type Sex } from "@/lib/who";

export type Measurement = { at: Date; weightKg: number | null; heightCm: number | null; headCm: number | null };

export type ChartRow = {
  day: number;
  month: number;
  p3: number;
  p15: number;
  p50: number;
  p85: number;
  p97: number;
  band: [number, number];
  child?: number;
  childLabel?: string;
  percentile?: string;
  date?: string;
};

export type IndicatorSeries = {
  indicator: Indicator;
  unit: string;
  rows: ChartRow[];
  xMaxMonth: number;
  latest: { value: string; percentile: string | null; age: number } | null;
  count: number;
};

const DAY_MS = 86_400_000;
const DAYS_PER_MONTH = 30.4375;
const pick: Record<Indicator, (m: Measurement) => number | null> = {
  weight: (m) => m.weightKg,
  length: (m) => m.heightCm,
  head: (m) => m.headCm,
};
const kind = (i: Indicator) => (i === "weight" ? "weight" : "length");

export function buildSeries(
  sex: Sex,
  indicator: Indicator,
  dob: Date,
  measurements: Measurement[],
  units: Units,
  todayDay: number,
  format: (v: number) => string,
  formatDate: (d: Date) => string,
): IndicatorSeries {
  const conv = (v: number) => toDisplay[kind(indicator)](v, units);
  const pts = measurements
    .map((m) => ({ m, v: pick[indicator](m), day: Math.round((m.at.getTime() - dob.getTime()) / DAY_MS) }))
    .filter((p): p is { m: Measurement; v: number; day: number } => p.v != null && p.day >= 0 && p.day <= WHO_MAX_DAY)
    .sort((a, b) => a.day - b.day); // stable: same-day entries stay newest first

  // Show a little ahead of today, at least the first six months, never past 5 years.
  const lastDay = Math.max(todayDay, pts.at(-1)?.day ?? 0);
  const xMaxMonth = Math.min(60, Math.max(6, Math.ceil(lastDay / DAYS_PER_MONTH) + 2));
  const toDay = Math.min(WHO_MAX_DAY, Math.round(xMaxMonth * DAYS_PER_MONTH));

  const row = (day: number): ChartRow => {
    const [p3, p15, p50, p85, p97] = PERCENTILES.map(({ z }) => conv(valueAt(sex, indicator, day, z)!));
    return { day, month: day / DAYS_PER_MONTH, p3, p15, p50, p85, p97, band: [p15, p85] };
  };
  const byDay = new Map<number, ChartRow>(curves(sex, indicator, toDay).map(({ day }) => [day, row(day)]));
  // `measurements` arrive newest first; the first one seen for a day wins.
  const plotted = new Set<number>();
  for (const p of pts) {
    if (plotted.has(p.day)) continue;
    plotted.add(p.day);
    const r = byDay.get(p.day) ?? row(p.day);
    const z = zScore(sex, indicator, p.day, p.v);
    Object.assign(r, { child: conv(p.v), childLabel: format(p.v), percentile: z == null ? undefined : percentileLabel(z), date: formatDate(p.m.at) });
    byDay.set(p.day, r);
  }
  const last = pts.find((p) => p.day === pts.at(-1)!.day);
  const lastZ = last ? zScore(sex, indicator, last.day, last.v) : null;
  return {
    indicator,
    unit: unitLabel(kind(indicator), units),
    rows: [...byDay.values()].sort((a, b) => a.day - b.day),
    xMaxMonth,
    latest: last ? { value: format(last.v), percentile: lastZ == null ? null : percentileLabel(lastZ), age: last.day } : null,
    count: pts.length,
  };
}
