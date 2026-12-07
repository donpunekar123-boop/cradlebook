"use client";

import { useState, useSyncExternalStore } from "react";
import { toast } from "@/lib/toast";

import { Switch } from "@/components/ui/switch";

export type PrefsView = { pushEnabled: boolean; quietHoursStart: string; quietHoursEnd: string; vaccineLeadDays: number; timezone: string };

const ZONES = ["UTC", "Asia/Kolkata", "Asia/Dubai", "Asia/Riyadh", "Asia/Karachi", "Asia/Singapore", "Europe/London", "Europe/Amsterdam", "America/New_York", "America/Los_Angeles", "Australia/Sydney"];

const noop = () => () => {};
const row = "flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-3 py-4";
const input = "h-11 rounded-lg border border-input bg-surface px-3 text-sm tabular-nums";

/** This parent's own settings: saved as each one changes. */
export function PreferencesForm({ initial }: { initial: PrefsView }) {
  const [prefs, setPrefs] = useState(initial);
  // The phone's own zone joins the list after hydration, so server and client agree.
  const local = useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => null);
  const zones = [...new Set([prefs.timezone, ...(local ? [local] : []), ...ZONES])];

  async function save(patch: Partial<PrefsView>) {
    const before = prefs;
    setPrefs({ ...prefs, ...patch });
    const res = await fetch("/api/notifications/preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    if (res.ok) toast("Saved");
    else {
      setPrefs(before);
      toast.error("Could not save that. Try again");
    }
  }

  return (
    <ul className="divide-y divide-hairline border-y border-hairline">
      <li className={row}>
        <label htmlFor="push-on">
          <span className="block">Push notifications</span>
          <span className="text-label text-muted-foreground">On every phone you turned them on for</span>
        </label>
        <Switch id="push-on" checked={prefs.pushEnabled} onCheckedChange={(v) => void save({ pushEnabled: v })} />
      </li>
      <li className={row}>
        <span className="min-w-40 flex-1">
          <span className="block">Quiet hours</span>
          <span className="text-label text-muted-foreground">No sounds; reminders wait under the bell</span>
        </span>
        <span className="flex items-center gap-2">
          <input aria-label="Quiet from" type="time" value={prefs.quietHoursStart} onChange={(e) => e.target.value && void save({ quietHoursStart: e.target.value })} className={input} />
          <span className="text-muted-foreground">to</span>
          <input aria-label="Quiet until" type="time" value={prefs.quietHoursEnd} onChange={(e) => e.target.value && void save({ quietHoursEnd: e.target.value })} className={input} />
        </span>
      </li>
      <li className={row}>
        <label htmlFor="lead">Vaccine reminder</label>
        <select id="lead" value={prefs.vaccineLeadDays} onChange={(e) => void save({ vaccineLeadDays: Number(e.target.value) })} className={`${input} max-w-full`}>
          {[0, 1, 2, 3, 5, 7].map((d) => (
            <option key={d} value={d}>
              {d === 0 ? "Only on the day" : `${d} ${d === 1 ? "day" : "days"} before, and on the day`}
            </option>
          ))}
        </select>
      </li>
      <li className={row}>
        <label htmlFor="tz">Time zone</label>
        <select id="tz" value={prefs.timezone} onChange={(e) => void save({ timezone: e.target.value })} className={`${input} max-w-48`}>
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </li>
    </ul>
  );
}
