import "server-only";

import type { NotificationPreference, Parent, Reminder } from "@/generated/prisma/client";
import { ageAt } from "@/lib/format";
import { db } from "@/lib/db";
import { loggedByFor } from "@/lib/feeding";
import { pushToParents } from "@/lib/push";
import { pronounsFor, type PronounKey } from "@/lib/pronouns";
import { ACTION_URL, birthDayOf, DEFAULT_TZ, ensureBuiltins, recipientsOf } from "@/lib/reminders";
import type { Viewer } from "@/lib/session";
import { addDays, dateKey, inQuietHours, localParts, nextOccurrence, zonedToUtc } from "@/lib/zoned-time";

const MIN = 60_000;
const HOUR = 60 * MIN;
/** A reminder missed by more than this (the scheduler was down) is skipped, not sent late. */
const STALE_AFTER = 23 * HOUR;

// ───────────── Preferences ─────────────

export async function getPreferences(viewer: Pick<Viewer, "email" | "role">) {
  const email = viewer.email.toLowerCase();
  return db.notificationPreference.upsert({
    where: { userEmail: email },
    create: { userEmail: email, parentRole: loggedByFor(viewer) },
    update: {},
  });
}

export async function updatePreferences(viewer: Pick<Viewer, "email" | "role">, v: Partial<Pick<NotificationPreference, "pushEnabled" | "quietHoursStart" | "quietHoursEnd" | "vaccineLeadDays" | "timezone">>) {
  const email = viewer.email.toLowerCase();
  return db.notificationPreference.upsert({
    where: { userEmail: email },
    create: { userEmail: email, parentRole: loggedByFor(viewer), ...v },
    update: v,
  });
}

/** Both parents' preferences, with defaults for one who never opened the settings. */
async function preferencesByRole() {
  const rows = await db.notificationPreference.findMany();
  const fallback = (role: Parent) =>
    ({ parentRole: role, pushEnabled: true, quietHoursStart: "22:00", quietHoursEnd: "07:00", vaccineLeadDays: 3, timezone: DEFAULT_TZ }) as const;
  const of = (role: Parent) => rows.find((r) => r.parentRole === role) ?? fallback(role);
  return { MOM: of("MOM"), DAD: of("DAD") };
}

// ───────────── The notification center ─────────────

const forRole = (viewer: Pick<Viewer, "role">) => ({ in: [loggedByFor(viewer), "BOTH" as const] });

export async function listNotifications(childId: string, viewer: Pick<Viewer, "role">) {
  const now = new Date();
  const where = {
    childId,
    recipientRole: forRole(viewer),
    createdAt: { gte: new Date(now.getTime() - 30 * 24 * HOUR) },
    OR: [{ snoozedUntil: null }, { snoozedUntil: { lte: now } }],
  };
  const [items, unread] = await Promise.all([
    db.inAppNotification.findMany({ where, orderBy: { createdAt: "desc" }, take: 40 }),
    db.inAppNotification.count({ where: { ...where, isRead: false } }),
  ]);
  return { items, unread };
}

/** Reminders still to come today for this parent, in their own time zone. */
export async function upcomingToday(childId: string, viewer: Pick<Viewer, "role" | "email">) {
  const pref = await getPreferences(viewer);
  const now = new Date();
  const tomorrow = addDays(localParts(now, pref.timezone), 1);
  const reminders = await db.reminder.findMany({
    where: { childId, enabled: true, nextTriggerAt: { gt: now }, ...(viewer.role === "mother" ? { notifyMom: true } : { notifyDad: true }) },
    orderBy: { nextTriggerAt: "asc" },
  });
  const endOfDay = zonedToUtc(tomorrow, 0, 0, pref.timezone).getTime();
  return reminders.filter((r) => r.nextTriggerAt.getTime() < endOfDay && (r.scheduleType !== "FEED_GAP_HOURS" || r.lastTriggeredAt == null || r.nextTriggerAt > r.lastTriggeredAt));
}

export async function markNotification(childId: string, viewer: Pick<Viewer, "role">, id: string, action: "read" | "done" | "snooze", minutes = 30) {
  const n = await db.inAppNotification.findFirst({ where: { id, childId, recipientRole: forRole(viewer) } });
  if (!n) return null;
  return db.inAppNotification.update({
    where: { id },
    data: action === "snooze" ? { isRead: true, snoozedUntil: new Date(Date.now() + minutes * MIN) } : { isRead: true, snoozedUntil: null },
  });
}

export async function markAllRead(childId: string, viewer: Pick<Viewer, "role">) {
  await db.inAppNotification.updateMany({ where: { childId, recipientRole: forRole(viewer), isRead: false }, data: { isRead: true } });
}

// ───────────── Dispatcher ─────────────

type Prefs = Awaited<ReturnType<typeof preferencesByRole>>;
type Summary = { reminders: number; vaccines: number; feedGap: number; resent: number; skippedStale: number; pushed: number; expired: number };

const recipientOf = (roles: Parent[]) => (roles.length === 2 ? "BOTH" : roles[0]);

/** Writes the in-app note and pushes it to whoever isn't in quiet hours. */
async function deliver(
  childId: string,
  roles: Parent[],
  prefs: Prefs,
  n: { title: string; body: string; url: string; category: string; reminderId?: string; dedupeKey?: string },
  summary: Summary,
  now: Date,
) {
  if (!roles.length) return false;
  if (n.dedupeKey) {
    const exists = await db.inAppNotification.count({ where: { dedupeKey: n.dedupeKey } });
    if (exists) return false;
  }
  try {
    await db.inAppNotification.create({
      data: { childId, recipientRole: recipientOf(roles), title: n.title, body: n.body, actionUrl: n.url, category: n.category, reminderId: n.reminderId, dedupeKey: n.dedupeKey },
    });
  } catch (e) {
    // Another run wrote the same deduped alert a moment ago.
    if ((e as { code?: string }).code === "P2002") return false;
    throw e;
  }
  const awake = roles.filter((r) => prefs[r].pushEnabled && !inQuietHours(now, prefs[r].timezone, prefs[r].quietHoursStart, prefs[r].quietHoursEnd));
  const res = await pushToParents(awake, { title: n.title, body: n.body, url: n.url, tag: n.dedupeKey ?? n.reminderId });
  summary.pushed += res.sent;
  summary.expired += res.expired;
  return true;
}

/** Moves a reminder to its next slot, but only if no other run did first. */
async function claim(r: Reminder, next: Date | null, now: Date) {
  const res = await db.reminder.updateMany({
    where: { id: r.id, nextTriggerAt: r.nextTriggerAt },
    data: next ? { nextTriggerAt: next, lastTriggeredAt: now } : { enabled: false, lastTriggeredAt: now },
  });
  return res.count === 1;
}

async function vaccineAlerts(childId: string, r: Reminder, roles: Parent[], prefs: Prefs, summary: Summary, now: Date) {
  const today = localParts(now, r.timezone);
  const wanted = new Map<string, { kind: "today" | "soon"; date: string; roles: Parent[] }>();
  for (const role of roles) {
    for (const [kind, offset] of [["today", 0], ["soon", prefs[role].vaccineLeadDays]] as const) {
      if (kind === "soon" && offset === 0) continue;
      const date = dateKey(addDays(today, offset));
      const key = `${kind}:${date}`;
      const entry = wanted.get(key) ?? { kind, date, roles: [] };
      entry.roles.push(role);
      wanted.set(key, entry);
    }
  }
  for (const w of wanted.values()) {
    const doses = await db.vaccineRecord.findMany({
      where: { childId, status: "UPCOMING", dueDate: new Date(`${w.date}T00:00:00Z`) },
      orderBy: { sortOrder: "asc" },
      select: { vaccineName: true },
    });
    if (!doses.length) continue;
    const names = [...new Set(doses.map((d) => d.vaccineName))].join(", ");
    const when = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${w.date}T00:00:00Z`));
    const sent = await deliver(
      childId,
      w.roles,
      prefs,
      {
        title: w.kind === "today" ? "Vaccines due today" : `Vaccines due ${when}`,
        body: names,
        url: "/vaccines",
        category: "VACCINE",
        reminderId: r.id,
        dedupeKey: `vax:${w.kind}:${w.date}:${recipientOf(w.roles)}`,
      },
      summary,
      now,
    );
    if (sent) summary.vaccines++;
  }
}

function bodyFor(r: Reminder, child: { dateOfBirth: Date; name: string; nickname: string | null; pronouns: PronounKey }, now: Date) {
  if (r.note) return r.note;
  if (r.systemKey === "MONTHLY_KEEPSAKE") {
    const pro = pronounsFor(child.pronouns);
    return `${child.nickname || child.name} ${pro.is} ${ageAt(child.dateOfBirth, now)} today. Take this month's photo and write ${pro.them} a letter.`;
  }
  return r.scheduleType === "ONCE" ? "Reminder" : "Your regular reminder";
}

async function feedGap(childId: string, r: Reminder, prefs: Prefs, summary: Summary, now: Date) {
  const hours = r.intervalValue ?? 3;
  const last = await db.milkFeed.findFirst({ where: { childId }, orderBy: { timestamp: "desc" }, select: { timestamp: true } });
  if (!last) return;
  const due = new Date(last.timestamp.getTime() + hours * HOUR);
  if (due.getTime() !== r.nextTriggerAt.getTime()) await db.reminder.update({ where: { id: r.id }, data: { nextTriggerAt: due } });
  if (now < due || now.getTime() - due.getTime() > 12 * HOUR) return;
  if (r.lastTriggeredAt && r.lastTriggeredAt >= last.timestamp) return;
  // Quiet hours: no feed-gap alerts at all, not even in the app, until someone is awake.
  const roles = recipientsOf(r).filter((role) => !inQuietHours(now, prefs[role].timezone, prefs[role].quietHoursStart, prefs[role].quietHoursEnd));
  if (!roles.length) return;
  const claimed = await db.reminder.updateMany({ where: { id: r.id, OR: [{ lastTriggeredAt: null }, { lastTriggeredAt: { lt: last.timestamp } }] }, data: { lastTriggeredAt: now } });
  if (!claimed.count) return;
  const since = Math.floor((now.getTime() - last.timestamp.getTime()) / HOUR);
  const sent = await deliver(
    childId,
    roles,
    prefs,
    { title: "No milk feed logged", body: `It has been ${since} hours since the last feed.`, url: "/feeding", category: "FEEDING", reminderId: r.id, dedupeKey: `gap:${last.timestamp.toISOString()}` },
    summary,
    now,
  );
  if (sent) summary.feedGap++;
}

/**
 * One pass: due reminders, vaccine alerts, the feed-gap rule and snoozed
 * notifications. Run by /api/cron/notifications every 15 minutes (or daily).
 */
export async function dispatch(now = new Date()): Promise<Summary> {
  const summary: Summary = { reminders: 0, vaccines: 0, feedGap: 0, resent: 0, skippedStale: 0, pushed: 0, expired: 0 };
  const child = await db.childProfile.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true, dateOfBirth: true, name: true, nickname: true, pronouns: true } });
  if (!child) return summary;
  await ensureBuiltins(child.id, child.dateOfBirth);
  const prefs = await preferencesByRole();

  // The feed-gap rule follows feeds, not the clock.
  const gaps = await db.reminder.findMany({ where: { childId: child.id, enabled: true, scheduleType: "FEED_GAP_HOURS" } });
  for (const r of gaps) await feedGap(child.id, r, prefs, summary, now);

  const due = await db.reminder.findMany({
    where: { childId: child.id, enabled: true, scheduleType: { not: "FEED_GAP_HOURS" }, nextTriggerAt: { lte: now } },
    orderBy: { nextTriggerAt: "asc" },
  });
  for (const r of due) {
    const next = r.scheduleType === "ONCE" ? null : nextOccurrence(r, now, birthDayOf(child.dateOfBirth));
    if (!(await claim(r, next, now))) continue;
    if (now.getTime() - r.nextTriggerAt.getTime() > STALE_AFTER) {
      summary.skippedStale++;
      continue;
    }
    const roles = recipientsOf(r);
    if (r.category === "VACCINE" && r.systemKey === "VACCINES") {
      await vaccineAlerts(child.id, r, roles, prefs, summary, now);
      continue;
    }
    const sent = await deliver(
      child.id,
      roles,
      prefs,
      { title: r.title, body: bodyFor(r, child, now), url: ACTION_URL[r.category], category: r.category, reminderId: r.id, dedupeKey: `rem:${r.id}:${r.nextTriggerAt.toISOString()}` },
      summary,
      now,
    );
    if (sent) summary.reminders++;
  }

  // Snoozed notifications come back.
  const woken = await db.inAppNotification.findMany({ where: { childId: child.id, snoozedUntil: { lte: now } } });
  for (const n of woken) {
    const r = await db.inAppNotification.updateMany({ where: { id: n.id, snoozedUntil: n.snoozedUntil }, data: { snoozedUntil: null, isRead: false } });
    if (!r.count) continue;
    const roles: Parent[] = n.recipientRole === "BOTH" ? ["MOM", "DAD"] : [n.recipientRole];
    const awake = roles.filter((role) => prefs[role].pushEnabled && !inQuietHours(now, prefs[role].timezone, prefs[role].quietHoursStart, prefs[role].quietHoursEnd));
    const res = await pushToParents(awake, { title: n.title, body: n.body, url: n.actionUrl, tag: n.id });
    summary.pushed += res.sent;
    summary.expired += res.expired;
    summary.resent++;
  }
  return summary;
}
