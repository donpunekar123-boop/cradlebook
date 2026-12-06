/**
 * WHO Child Growth Standards for girls and boys, 0 to 5 years, from WHO's expanded
 * (daily) LMS tables in src/data/who. Values are computed with the LMS method:
 *   value(z) = M · (1 + L·S·z)^(1/L)
 *   z(x)     = ((x/M)^L − 1) / (L·S)
 * Beyond ±3 SD the z-score uses WHO's restricted extrapolation for indicators
 * whose L ≠ 1 (weight), as specified in the WHO anthro macro documentation.
 */
import boysHead from "@/data/who/boys-head.json";
import boysLength from "@/data/who/boys-length.json";
import boysWeight from "@/data/who/boys-weight.json";
import girlsHead from "@/data/who/girls-head.json";
import girlsLength from "@/data/who/girls-length.json";
import girlsWeight from "@/data/who/girls-weight.json";

export type Indicator = "weight" | "length" | "head";
/** Matches the Prisma `Sex` enum; selects the girls' or boys' standards. */
export type Sex = "FEMALE" | "MALE";
type Table = { L: number[]; M: number[]; S: number[] };

const TABLES: Record<Sex, Record<Indicator, Table>> = {
  FEMALE: { weight: girlsWeight, length: girlsLength, head: girlsHead },
  MALE: { weight: boysWeight, length: boysLength, head: boysHead },
};
export const WHO_MAX_DAY = girlsWeight.L.length - 1; // 1856 days ≈ 5 years

/** Percentiles WHO prints on its charts, with their z-scores. */
export const PERCENTILES = [
  { p: 3, z: -1.88079 },
  { p: 15, z: -1.03643 },
  { p: 50, z: 0 },
  { p: 85, z: 1.03643 },
  { p: 97, z: 1.88079 },
] as const;

function lms(sex: Sex, ind: Indicator, day: number) {
  if (!(day >= 0 && day <= WHO_MAX_DAY)) return null;
  const t = TABLES[sex][ind];
  const i = Math.floor(day);
  const f = day - i;
  if (f === 0 || i === WHO_MAX_DAY) return { L: t.L[i], M: t.M[i], S: t.S[i] };
  const lerp = (a: number[]) => a[i] + (a[i + 1] - a[i]) * f;
  return { L: lerp(t.L), M: lerp(t.M), S: lerp(t.S) };
}

const valueFromLms = ({ L, M, S }: { L: number; M: number; S: number }, z: number) =>
  L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);

/** The measurement at a given z-score and age in days, or null outside 0–5 years. */
export function valueAt(sex: Sex, ind: Indicator, day: number, z: number): number | null {
  const p = lms(sex, ind, day);
  return p ? valueFromLms(p, z) : null;
}

/** z-score of a measurement at an age in days, or null outside 0–5 years. */
export function zScore(sex: Sex, ind: Indicator, day: number, x: number): number | null {
  const p = lms(sex, ind, day);
  if (!p || !(x > 0)) return null;
  const { L, M, S } = p;
  const z = L === 0 ? Math.log(x / M) / S : (Math.pow(x / M, L) - 1) / (L * S);
  if (Math.abs(z) <= 3 || L === 1) return z;
  // WHO restricted application beyond ±3 SD: extrapolate linearly using the 2–3 SD gap.
  if (z > 3) {
    const sd3 = valueFromLms(p, 3);
    return 3 + (x - sd3) / (sd3 - valueFromLms(p, 2));
  }
  const sd3 = valueFromLms(p, -3);
  return -3 + (x - sd3) / (valueFromLms(p, -2) - sd3);
}

/** Standard normal CDF (Abramowitz–Stegun 7.1.26 erf, |error| < 1.5e-7), as a percentile 0–100. */
export function percentileFromZ(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return 50 * (1 + Math.sign(z) * erf);
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

/** "62nd", "3rd", "below the 1st". Rounded the way growth charts are read. */
export function percentileLabel(z: number): string {
  const p = percentileFromZ(z);
  if (p < 1) return "below the 1st";
  if (p > 99) return "above the 99th";
  return ordinal(Math.round(p));
}

/**
 * Sample the percentile curves from birth to `toDay`: weekly for the first
 * three months (where curves bend most), then every 14 days.
 */
export function curves(sex: Sex, ind: Indicator, toDay: number) {
  const end = Math.min(Math.max(toDay, 0), WHO_MAX_DAY);
  const days: number[] = [];
  for (let d = 0; d <= end; d += d < 91 ? 7 : 14) days.push(d);
  if (days.at(-1) !== end) days.push(end);
  return days.map((day) => ({
    day,
    values: PERCENTILES.map(({ z }) => valueAt(sex, ind, day, z)!),
  }));
}
