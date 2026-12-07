import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PreferencesForm } from "@/components/notifications/preferences-form";
import { PushCard } from "@/components/notifications/push-card";
import { RemindersList } from "@/components/notifications/reminders-list";
import { Empty } from "@/components/shell/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { getPreferences } from "@/lib/notifications";
import { vapidPublicKey } from "@/lib/push";
import { ensureBuiltins, listReminders } from "@/lib/reminders";
import { getChild, requireViewer } from "@/lib/session";
import { dateKey, localParts } from "@/lib/zoned-time";

export const metadata: Metadata = { title: "Notifications" };

async function Content() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) return <Empty>Add your child’s profile first</Empty>;
  await ensureBuiltins(child.id, child.dateOfBirth);
  const [pref, reminders] = await Promise.all([getPreferences(viewer), listReminders(child.id)]);

  return (
    <>
      <PushCard vapidKey={vapidPublicKey()} />

      <h2 className="mt-10 mb-2 font-serif text-title">This phone and you</h2>
      <PreferencesForm
        initial={{
          pushEnabled: pref.pushEnabled,
          quietHoursStart: pref.quietHoursStart,
          quietHoursEnd: pref.quietHoursEnd,
          vaccineLeadDays: pref.vaccineLeadDays,
          timezone: pref.timezone,
        }}
      />

      <h2 className="mt-10 mb-2 font-serif text-title">Built-in reminders</h2>
      <RemindersList
        today={dateKey(localParts(new Date(), pref.timezone))}
        initial={reminders.map((r) => ({
          id: r.id,
          systemKey: r.systemKey,
          title: r.title,
          note: r.note,
          category: r.category,
          scheduleType: r.scheduleType,
          timeOfDay: r.timeOfDay,
          intervalValue: r.intervalValue,
          timezone: r.timezone,
          nextTriggerAt: r.nextTriggerAt.toISOString(),
          enabled: r.enabled,
          notifyMom: r.notifyMom,
          notifyDad: r.notifyDad,
        }))}
      />
    </>
  );
}

export default function NotificationSettingsPage() {
  return (
    <div className="max-w-xl">
      <header className="flex h-14 items-center">
        <Link
          href="/settings"
          className="-ml-2 flex items-center gap-1 min-h-11 rounded-full pr-3 pl-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-5" strokeWidth={1.5} />
          Settings
        </Link>
      </header>
      <h1 className="mt-4 mb-8 text-headline sm:text-display">Notifications</h1>
      <Suspense fallback={<Skeleton className="h-64 rounded-lg" />}>
        <Content />
      </Suspense>
    </div>
  );
}
