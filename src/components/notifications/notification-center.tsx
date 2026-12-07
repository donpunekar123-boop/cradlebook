"use client";

import { Bell, Check, Clock3, Settings2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "@/lib/toast";

import { formatSince, timeOf, useNow } from "@/components/feeding/shared";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Item = { id: string; title: string; body: string; url: string | null; category: string; isRead: boolean; at: string };
type Upcoming = { id: string; title: string; category: string; at: string; feedGap: boolean };
type Data = { unread: number; items: Item[]; upcoming: Upcoming[] };

type Ctx = { unread: number; open: () => void };
const NotificationContext = createContext<Ctx>({ unread: 0, open: () => {} });
export const useNotifications = () => useContext(NotificationContext);

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.ok;
}

/**
 * The bell's data and drawer, mounted once in the signed-in shell. It refreshes
 * when the app comes back to the foreground and every two minutes while open.
 */
export function NotificationCenterProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [isOpen, setOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } catch {
      // Offline: keep what we have.
    }
  }, []);

  useEffect(() => {
    // First load once the page is idle, then on focus and every two minutes.
    const first = setTimeout(load, 300);
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(() => document.visibilityState === "visible" && void load(), 120_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const open = useCallback(() => {
    setOpen(true);
    void load();
  }, [load]);

  const ctx = useMemo(() => ({ unread: data?.unread ?? 0, open }), [data?.unread, open]);
  return (
    <NotificationContext.Provider value={ctx}>
      {children}
      <AdaptiveSheet open={isOpen} onOpenChange={setOpen}>
        <Center data={data} setData={setData} reload={load} close={() => setOpen(false)} />
      </AdaptiveSheet>
    </NotificationContext.Provider>
  );
}

/** A frosted glass bell; a small lavender dot when something is unread. */
export function BellButton({ className }: { className?: string }) {
  const { unread, open } = useNotifications();
  return (
    <motion.button
      type="button"
      onClick={open}
      whileTap={{ scale: 0.9 }}
      transition={spring.press}
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className={cn("glass relative flex size-11 shrink-0 items-center justify-center rounded-full text-foreground print:hidden", className)}
    >
      <Bell className="size-[18px]" strokeWidth={1.5} />
      <AnimatePresence>
        {unread > 0 && (
          <motion.span
            key="dot"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={spring.press}
            aria-hidden
            className="absolute top-2.5 right-3 size-2 rounded-full bg-lavender ring-2 ring-background"
          />
        )}
      </AnimatePresence>
    </motion.button>
  );
}

const ago = (iso: string, now: number | null) => {
  if (!now) return "";
  const s = formatSince(now - new Date(iso).getTime());
  return s === "Just now" ? s : `${s} ago`;
};

function Center({ data, setData, reload, close }: { data: Data | null; setData: (d: Data) => void; reload: () => Promise<void>; close: () => void }) {
  const router = useRouter();
  const now = useNow();

  async function act(n: Item, action: "done" | "snooze") {
    if (!data) return;
    setData({ ...data, unread: Math.max(0, data.unread - (n.isRead ? 0 : 1)), items: action === "snooze" ? data.items.filter((x) => x.id !== n.id) : data.items.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)) });
    const ok = await send(`/api/notifications/${n.id}`, "PATCH", { action, minutes: 30 });
    if (!ok) {
      toast.error("Could not update it. Try again in a moment");
      return void reload();
    }
    toast(action === "done" ? `Done · ${n.title}` : "Snoozed for 30 minutes");
  }

  async function actUpcoming(u: Upcoming, action: "done" | "snooze") {
    const ok = await send(`/api/reminders/${u.id}/occurrence`, "PATCH", { action, minutes: 30 });
    if (!ok) return void toast.error("Could not update it. Try again in a moment");
    toast(action === "done" ? `Done for today · ${u.title}` : `${u.title} moved 30 minutes later`);
    void reload();
  }

  async function readAll() {
    if (!data) return;
    setData({ ...data, unread: 0, items: data.items.map((x) => ({ ...x, isRead: true })) });
    if (!(await send("/api/notifications", "PATCH"))) void reload();
  }

  function go(n: Item) {
    if (!n.isRead) void send(`/api/notifications/${n.id}`, "PATCH", { action: "read" });
    close();
    if (n.url) router.push(n.url);
  }

  const pill = "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-label font-medium transition-colors";
  return (
    <div className="px-5 pt-4 pb-6">
      <div className="flex items-center justify-between gap-4">
        <AdaptiveSheetTitle className="font-serif text-title font-normal">Notifications</AdaptiveSheetTitle>
        <div className="-mr-2 flex items-center gap-1">
          {data && data.unread > 0 && (
            <button type="button" onClick={readAll} className="h-9 rounded-full px-3 text-sm text-link">
              Mark all read
            </button>
          )}
          <Link href="/settings/notifications" onClick={close} aria-label="Notification settings" className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground">
            <Settings2 className="size-[18px]" strokeWidth={1.5} />
          </Link>
        </div>
      </div>
      <AdaptiveSheetDescription className="sr-only">Reminders for today and recent notifications</AdaptiveSheetDescription>

      {!data ? (
        <div className="mt-6 grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-sunken" />
          ))}
        </div>
      ) : (
        <>
          {data.upcoming.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-1 text-label font-medium text-muted-foreground">Still to come today</h3>
              <ul className="divide-y divide-hairline">
                {data.upcoming.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <span className="block truncate">{u.title}</span>
                      <span className="text-label text-muted-foreground tabular-nums">{u.feedGap ? `If no feed by ${timeOf(u.at)}` : timeOf(u.at)}</span>
                    </span>
                    <span className="flex shrink-0 gap-1">
                      {!u.feedGap && (
                        <button type="button" onClick={() => void actUpcoming(u, "snooze")} className={cn(pill, "text-muted-foreground hover:bg-muted")} aria-label={`Snooze ${u.title} 30 minutes`}>
                          <Clock3 className="size-3.5" strokeWidth={1.5} />
                          30m
                        </button>
                      )}
                      <button type="button" onClick={() => void actUpcoming(u, "done")} className={cn(pill, "bg-muted text-foreground")}>
                        <Check className="size-3.5" strokeWidth={1.75} />
                        Done
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-5">
            {data.upcoming.length > 0 && <h3 className="mb-1 text-label font-medium text-muted-foreground">Recent</h3>}
            {data.items.length ? (
              <ul className="divide-y divide-hairline">
                <AnimatePresence initial={false}>
                  {data.items.map((n) => (
                    <motion.li key={n.id} layout exit={{ opacity: 0, height: 0 }} transition={spring.gentle} className="py-3">
                      <button type="button" onClick={() => go(n)} className="block w-full text-left">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className={cn("min-w-0 truncate", !n.isRead && "font-medium")}>
                            {!n.isRead && <span aria-hidden className="mr-2 inline-block size-1.5 -translate-y-0.5 rounded-full bg-lavender" />}
                            {n.title}
                          </span>
                          <span className="shrink-0 text-label text-muted-foreground tabular-nums">{ago(n.at, now)}</span>
                        </span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">{n.body}</span>
                      </button>
                      {!n.isRead && (
                        <span className="mt-2 flex gap-1">
                          <button type="button" onClick={() => void act(n, "done")} className={cn(pill, "bg-muted text-foreground")}>
                            <Check className="size-3.5" strokeWidth={1.75} />
                            Mark done
                          </button>
                          <button type="button" onClick={() => void act(n, "snooze")} className={cn(pill, "text-muted-foreground hover:bg-muted")}>
                            <Clock3 className="size-3.5" strokeWidth={1.5} />
                            Snooze 30m
                          </button>
                        </span>
                      )}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            ) : (
              <p className="py-6 text-sm text-muted-foreground">Nothing new</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
