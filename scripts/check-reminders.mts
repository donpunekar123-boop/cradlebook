// Self-check for reminder scheduling, quiet hours and play/milestone data. Run: npm run test:reminders
import { MILESTONES, focusAge } from "../src/data/milestones";
import { BRACKETS, PLAY_ACTIVITIES, activitiesFor, bracketFor, pickForDay } from "../src/data/play-activities";
import { TRANSITIONS } from "../src/data/dev-transitions";
import { inQuietHours, localParts, nextOccurrence, zonedToUtc, type Schedule } from "../src/lib/zoned-time";

let failed = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { failed++; console.error("✗", msg); } };
const at = (s: string) => new Date(s);
const IST = "Asia/Kolkata";
const s = (x: Partial<Schedule>): Schedule => ({ scheduleType: "DAILY", timeOfDay: "17:00", intervalValue: null, timezone: IST, nextTriggerAt: at("2026-12-06T00:00:00Z"), ...x });

// Wall clock ↔ instant
check(zonedToUtc({ y: 2026, m: 12, d: 6 }, 17, 0, IST).toISOString() === "2026-12-06T11:30:00.000Z", "17:00 IST is 11:30 UTC");
check(zonedToUtc({ y: 2026, m: 3, d: 29 }, 9, 0, "Europe/Amsterdam").toISOString() === "2026-03-29T07:00:00.000Z", "Amsterdam after DST start");
check(zonedToUtc({ y: 2026, m: 1, d: 10 }, 9, 0, "Europe/Amsterdam").toISOString() === "2026-01-10T08:00:00.000Z", "Amsterdam winter");
const p = localParts(at("2026-12-06T20:00:00Z"), IST);
check(p.d === 7 && p.h === 1 && p.min === 30 && p.weekday === 1, "local parts roll into Monday 01:30");

// Daily
check(nextOccurrence(s({}), at("2026-12-06T10:00:00Z"))!.toISOString() === "2026-12-06T11:30:00.000Z", "daily: later today");
check(nextOccurrence(s({}), at("2026-12-06T11:30:00Z"))!.toISOString() === "2026-12-07T11:30:00.000Z", "daily: strictly after");
// Weekly keeps the weekday of its slot (Sunday 6 Dec 2026)
check(nextOccurrence(s({ scheduleType: "WEEKLY", nextTriggerAt: at("2026-12-06T11:30:00Z") }), at("2026-12-06T12:00:00Z"))!.toISOString() === "2026-12-13T11:30:00.000Z", "weekly");
// Monthly on her birth day, clamped to short months
check(nextOccurrence(s({ scheduleType: "MONTHLY", timeOfDay: "09:30" }), at("2026-12-06T00:00:00Z"), 31)!.toISOString() === "2026-12-31T04:00:00.000Z", "monthly: 31 Dec");
check(nextOccurrence(s({ scheduleType: "MONTHLY", timeOfDay: "09:30" }), at("2027-01-31T05:00:00Z"), 31)!.toISOString() === "2027-02-28T04:00:00.000Z", "monthly: clamps to 28 Feb");
// Every 14 days from its slot, never drifting with snoozes
const slot = at("2026-11-20T04:30:00Z"); // 10:00 IST
check(nextOccurrence(s({ scheduleType: "INTERVAL_DAYS", intervalValue: 14, timeOfDay: "10:00", nextTriggerAt: slot }), at("2026-12-06T00:00:00Z"))!.toISOString() === "2026-12-18T04:30:00.000Z", "interval: 14-day steps");
check(nextOccurrence(s({ scheduleType: "ONCE" }), at("2026-12-06T00:00:00Z")) === null, "once does not repeat");

// Quiet hours wrap midnight
check(inQuietHours(at("2026-12-06T17:00:00Z"), IST, "22:00", "07:00"), "22:30 IST is quiet");
check(inQuietHours(at("2026-12-06T01:00:00Z"), IST, "22:00", "07:00"), "06:30 IST is quiet");
check(!inQuietHours(at("2026-12-06T01:30:00Z"), IST, "22:00", "07:00"), "07:00 IST is awake");
check(inQuietHours(at("2026-12-06T08:00:00Z"), IST, "13:00", "15:00"), "13:30 IST in a daytime window");

// Play and milestone data
const ids = new Set<string>();
for (const a of PLAY_ACTIVITIES) {
  check(!ids.has(a.id), `duplicate activity ${a.id}`);
  ids.add(a.id);
  check(a.steps.length >= 2 && a.steps.length <= 3, `${a.id} has 2–3 steps`);
  check(a.sourceUrl.startsWith("https://"), `${a.id} cites a source`);
  check(!/[!—]/.test(a.title + a.steps.join("") + a.why), `${a.id} copy has no ! or em dash`);
}
check(PLAY_ACTIVITIES.length >= 40, "40+ activities");
for (const b of BRACKETS) check(activitiesFor(b).length >= 6, `bracket ${b} has enough ideas`);
const day = pickForDay("6-9", "2026-12-06", new Set());
check(day.length === 3 && new Set(day.map((x) => x.pillar)).size === 3, "three ideas, three pillars");
check(pickForDay("6-9", "2026-12-06", new Set()).map((x) => x.id).join() === day.map((x) => x.id).join(), "same ideas for both parents");
check(bracketFor(0) === "0-3" && bracketFor(5) === "4-6" && bracketFor(6) === "6-9" && bracketFor(11) === "9-12" && bracketFor(20) === "12-18", "brackets");
const codes = new Set<string>();
for (const m of MILESTONES) {
  check(!codes.has(m.code), `duplicate milestone ${m.code}`);
  codes.add(m.code);
  check(!/overdue|behind|delay/i.test(m.title), `${m.code} wording stays calm`);
}
check(focusAge(5) === 6 && focusAge(6) === 9 && focusAge(30) === 18, "focus age");
check(TRANSITIONS.every((t) => t.items.length >= 3), "transitions per month");

if (failed) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("reminder scheduling, quiet hours and play data: ok");
