// Self-check of src/lib/who.ts against WHO's published SD columns (girls and boys).
// Run: npm run test:who
import { percentileFromZ, percentileLabel, valueAt as valueAtFor, zScore as zScoreFor, type Sex } from "../src/lib/who";

const valueAt = (ind: Ind, day: number, z: number) => valueAtFor("FEMALE", ind, day, z);
const zScore = (ind: Ind, day: number, x: number) => zScoreFor("FEMALE", ind, day, x);

type Ind = "weight" | "length" | "head";
// [indicator, day, -3SD, -2SD, median, +2SD, +3SD] from WHO's expanded tables.
const REF: [Ind, number, number, number, number, number, number][] = [
  ["weight", 0, 2.033, 2.395, 3.232, 4.23, 4.793],
  ["weight", 61, 3.449, 3.944, 5.132, 6.634, 7.525],
  ["weight", 365, 6.273, 7.041, 8.946, 11.506, 13.114],
  ["weight", 1095, 9.608, 10.802, 13.846, 18.131, 20.942],
  ["weight", 1856, 12.145, 13.854, 18.389, 25.19, 29.903],
  ["length", 0, 43.56, 45.422, 49.148, 52.873, 54.736],
  ["length", 365, 66.281, 68.856, 74.005, 79.154, 81.729],
  ["length", 730, 76.725, 79.95, 86.401, 92.851, 96.077],
  ["length", 1856, 95.562, 100.353, 109.935, 119.517, 124.308],
  ["head", 0, 30.326, 31.51, 33.879, 36.247, 37.432],
  ["head", 365, 40.817, 42.176, 44.894, 47.612, 48.971],
  ["head", 1856, 45.696, 47.119, 49.965, 52.811, 54.234],
];

let failed = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { failed++; console.error("✗", msg); } };

for (const [ind, day, ...vals] of REF) {
  [-3, -2, 0, 2, 3].forEach((z, i) => {
    const v = valueAt(ind, day, z)!;
    check(Math.abs(v - vals[i]) < 0.0015, `${ind} d${day} z${z}: ${v.toFixed(4)} ≠ ${vals[i]}`);
    const back = zScore(ind, day, vals[i])!;
    check(Math.abs(back - z) < 0.002, `${ind} d${day} z(${vals[i]}) = ${back.toFixed(4)} ≠ ${z}`);
  });
}
// Restricted extrapolation: a weight 1 kg above +3 SD at 1 year.
const zHigh = zScore("weight", 365, 14.114)!;
check(Math.abs(zHigh - (3 + 1 / (13.114 - 11.506))) < 0.01, `restricted z ${zHigh}`);
check(Math.abs(percentileFromZ(0) - 50) < 1e-6 && Math.abs(percentileFromZ(1.88079) - 97) < 0.01, "percentile CDF");
check(percentileLabel(-1.03643) === "15th" && percentileLabel(0.05) === "52nd" && percentileLabel(-2.6) === "below the 1st", "labels " + [percentileLabel(-1.03643), percentileLabel(0.05), percentileLabel(-2.6)]);
check(valueAt("weight", -1, 0) === null && valueAt("weight", 1857, 0) === null, "out of range");
check(Math.abs(valueAt("weight", 0.5, 0)! - (3.2322 + valueAt("weight", 1, 0)!) / 2) < 0.01, "interpolation");

// Boys: WHO's SD columns for the same days (wfa/lhfa/hcfa-boys-zscore-expanded-tables.xlsx).
const BOYS: [Ind, number, number, number, number, number, number][] = [
  ["weight", 0, 2.08, 2.459, 3.346, 4.419, 5.031],
  ["weight", 365, 6.926, 7.741, 9.646, 11.983, 13.341],
  ["weight", 1856, 12.459, 14.175, 18.497, 24.411, 28.171],
  ["length", 0, 44.205, 46.098, 49.884, 53.67, 55.564],
  ["length", 365, 68.611, 70.987, 75.739, 80.491, 82.867],
  ["length", 1856, 96.488, 101.158, 110.497, 119.836, 124.506],
  ["head", 0, 30.651, 31.921, 34.462, 37.002, 38.273],
  ["head", 365, 42.21, 43.494, 46.064, 48.633, 49.918],
  ["head", 1856, 46.285, 47.781, 50.775, 53.769, 55.266],
];
const boy: Sex = "MALE";
for (const [ind, day, ...vals] of BOYS) {
  [-3, -2, 0, 2, 3].forEach((z, i) => {
    const v = valueAtFor(boy, ind, day, z)!;
    check(Math.abs(v - vals[i]) < 0.0015, `boys ${ind} d${day} z${z}: ${v.toFixed(4)} ≠ ${vals[i]}`);
    const back = zScoreFor(boy, ind, day, vals[i])!;
    check(Math.abs(back - z) < 0.002, `boys ${ind} d${day} z(${vals[i]}) = ${back.toFixed(4)} ≠ ${z}`);
  });
}
check(valueAtFor("MALE", "weight", 365, 0)! > valueAtFor("FEMALE", "weight", 365, 0)!, "boys' median weight differs from girls'");

if (failed) { console.error(`${failed} WHO checks failed`); process.exit(1); }
console.log("WHO growth standard checks passed");
