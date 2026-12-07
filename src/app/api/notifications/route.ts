import { json, withParent } from "@/lib/api";
import { listNotifications, markAllRead, upcomingToday } from "@/lib/notifications";

/** GET: this parent's recent notifications, unread count and what is still to come today. */
export const GET = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    const [{ items, unread }, upcoming] = await Promise.all([listNotifications(childId, viewer), upcomingToday(childId, viewer)]);
    return json({
      unread,
      items: items.map((n) => ({ id: n.id, title: n.title, body: n.body, url: n.actionUrl, category: n.category, isRead: n.isRead, at: n.createdAt.toISOString() })),
      upcoming: upcoming.map((r) => ({ id: r.id, title: r.title, category: r.category, at: r.nextTriggerAt.toISOString(), feedGap: r.scheduleType === "FEED_GAP_HOURS" })),
    });
  });

/** PATCH: mark everything read. */
export const PATCH = (req: Request) =>
  withParent(req, async ({ viewer, childId }) => {
    await markAllRead(childId, viewer);
    return json({ ok: true });
  });
