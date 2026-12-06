// Self-check for the schedule JSON and due-date arithmetic. Run: npm run test:vaccines
import { ageLabel, doseState, dueDate, getSchedule, parseAt } from "../src/lib/vaccines";

let failed = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { failed++; console.error("✗", msg); } };
const d = (s: string) => new Date(`${s}T00:00:00Z`);
const iso = (x: Date) => x.toISOString().slice(0, 10);

for (const key of ["WHO", "IAP", "CDC"]) {
  const s = getSchedule(key);
  check(!!s && s.doses.length > 10, `${key} loads`);
  const seen = new Set<string>();
  for (const dose of s!.doses) {
    try { parseAt(dose.at); } catch { check(false, `${key} ${dose.code} bad age ${dose.at}`); }
    const k = `${dose.code}|${dose.dose}`;
    check(!seen.has(k), `${key} duplicate ${k}`);
    seen.add(k);
  }
  // Doses are listed in age order, so the timeline reads top to bottom.
  const days = s!.doses.map((x) => dueDate(d("2025-01-01"), x.at).getTime());
  check(days.every((v, i) => i === 0 || v >= days[i - 1]), `${key} not in age order`);
}
check(iso(dueDate(d("2025-07-16"), "6w")) === "2025-08-27", "6 weeks");
check(iso(dueDate(d("2025-07-16"), "9m")) === "2026-04-16", "9 months");
check(iso(dueDate(d("2025-01-31"), "1m")) === "2025-02-28", "month-end clamp");
check(iso(dueDate(d("2024-02-29"), "1y")) === "2025-02-28", "leap day");
check(iso(dueDate(d("2025-07-16"), "9y6m")) === "2035-01-16", "9y6m");
check(ageLabel("0d") === "Birth" && ageLabel("14w") === "14 weeks" && ageLabel("15m") === "15 months" && ageLabel("4y") === "4 years" && ageLabel("9y6m") === "9½ years", "labels");
const today = d("2026-01-01");
check(doseState("UPCOMING", d("2025-11-01"), today) === "overdue", "overdue");
check(doseState("UPCOMING", d("2026-01-10"), today) === "due", "due soon");
check(doseState("UPCOMING", d("2025-12-15"), today) === "due", "recently due");
check(doseState("UPCOMING", d("2026-03-01"), today) === "upcoming", "upcoming");
check(doseState("COMPLETED", d("2025-01-01"), today) === "given", "given");

if (failed) { console.error(`${failed} vaccine checks failed`); process.exit(1); }
console.log("Vaccine schedule checks passed");
