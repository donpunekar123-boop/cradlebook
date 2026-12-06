export type Units = "METRIC" | "IMPERIAL";

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

const trim = (n: number, digits: number) => n.toFixed(digits).replace(/\.?0+$/, "");

/** "7.4 kg" or "16 lb 5 oz". */
export function formatWeight(kg: number, units: Units): string {
  if (units === "METRIC") return `${trim(kg, kg < 10 ? 2 : 1)} kg`;
  const totalOz = Math.round((kg / KG_PER_LB) * 16);
  const lb = Math.floor(totalOz / 16);
  const oz = totalOz % 16;
  return oz ? `${lb} lb ${oz} oz` : `${lb} lb`;
}

/** "+180 g", "+1.2 kg", "+6 oz", "+2 lb 3 oz". */
export function formatWeightDelta(deltaKg: number, units: Units): string {
  const sign = deltaKg > 0 ? "+" : deltaKg < 0 ? "−" : "±";
  const abs = Math.abs(deltaKg);
  if (units === "METRIC") return abs < 1 ? `${sign}${Math.round(abs * 1000)} g` : `${sign}${trim(abs, 2)} kg`;
  const oz = Math.round((abs / KG_PER_LB) * 16);
  return oz < 16 ? `${sign}${oz} oz` : `${sign}${formatWeight(abs, "IMPERIAL")}`;
}

/** "57 cm" or "22.4 in". */
export function formatLength(cm: number, units: Units): string {
  return units === "METRIC" ? `${trim(cm, 1)} cm` : `${trim(cm / CM_PER_IN, 1)} in`;
}

/** Chart values: kg → lb, cm → in. */
export const toDisplay = {
  weight: (kg: number, u: Units) => (u === "METRIC" ? kg : kg / KG_PER_LB),
  length: (cm: number, u: Units) => (u === "METRIC" ? cm : cm / CM_PER_IN),
};

export const unitLabel = (kind: "weight" | "length", u: Units) =>
  kind === "weight" ? (u === "METRIC" ? "kg" : "lb") : u === "METRIC" ? "cm" : "in";
