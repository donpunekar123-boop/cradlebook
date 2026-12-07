"use client";

import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/lib/toast";

import { Segmented } from "@/components/feeding/shared";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { TactileButton } from "@/components/glass/tactile";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useSubmitTransition } from "@/lib/use-submit-guard";

export type ReminderView = {
  id: string;
  systemKey: string | null;
  title: string;
  note: string | null;
  category: string;
  scheduleType: "ONCE" | "DAILY" | "WEEKLY" | "MONTHLY" | "INTERVAL_DAYS" | "FEED_GAP_HOURS";
  timeOfDay: string | null;
  intervalValue: number | null;
  timezone: string;
  nextTriggerAt: string;
  enabled: boolean;
  notifyMom: boolean;
  notifyDad: boolean;
};

/** Built-ins in the order a parent meets them in a day. */
const BUILTIN_ORDER = ["PLAY_NUDGE", "FEED_GAP", "VITAMIN_D", "VACCINES", "TOY_ROTATION", "MONTHLY_KEEPSAKE"];

type Who = "MOM" | "DAD" | "BOTH";
const WHO = [
  { value: "MOM", label: "Mom" },
  { value: "DAD", label: "Dad" },
  { value: "BOTH", label: "Both" },
] as const;
const whoOf = (r: Pick<ReminderView, "notifyMom" | "notifyDad">): Who => (r.notifyMom && r.notifyDad ? "BOTH" : r.notifyMom ? "MOM" : "DAD");
const whoLabel = (r: ReminderView) => ({ MOM: "Mom", DAD: "Dad", BOTH: "Mom and Dad" })[whoOf(r)];

const REPEAT = [
  { value: "ONCE", label: "Once" },
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "INTERVAL_DAYS", label: "Every N days" },
] as const;
type CustomSchedule = (typeof REPEAT)[number]["value"];

const inZone = (iso: string, tz: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: tz }).format(new Date(iso));
const localDay = (iso: string, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

/** "17:00" → "5 PM", "09:30" → "9:30 AM", matching the time pickers. */
function clock(hm: string | null) {
  if (!hm) return "";
  const [h, m] = hm.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

export function scheduleLabel(r: ReminderView) {
  const t = clock(r.timeOfDay);
  switch (r.scheduleType) {
    case "DAILY":
      return r.systemKey === "VACCINES" ? `Checks the vaccine dates each morning at ${t}` : `Every day at ${t}`;
    case "WEEKLY":
      return `Every ${inZone(r.nextTriggerAt, r.timezone, { weekday: "long" })} at ${t}`;
    case "MONTHLY":
      return `On the monthly birthday at ${t}`;
    case "INTERVAL_DAYS":
      return `Every ${r.intervalValue} days at ${t}, next ${inZone(r.nextTriggerAt, r.timezone, { day: "numeric", month: "short" })}`;
    case "FEED_GAP_HOURS":
      return `If no milk feed is logged for ${r.intervalValue} hours`;
    case "ONCE":
      return `${inZone(r.nextTriggerAt, r.timezone, { day: "numeric", month: "short" })} at ${clock(r.timeOfDay)}`;
  }
}

async function send(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (res.ok) return { ok: true as const, data: res.status === 204 ? null : await res.json() };
  const err = (await res.json().catch(() => null)) as { error?: string; fields?: Record<string, string[]> } | null;
  return { ok: false as const, error: Object.values(err?.fields ?? {}).flat()[0] ?? err?.error ?? "Could not save that" };
}

export function RemindersList({ initial, today }: { initial: ReminderView[]; today: string }) {
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<ReminderView | "new" | null>(null);

  async function toggle(r: ReminderView, enabled: boolean) {
    setList((l) => l.map((x) => (x.id === r.id ? { ...x, enabled } : x)));
    const res = await send(`/api/reminders/${r.id}`, "PATCH", { enabled });
    if (!res.ok) {
      setList((l) => l.map((x) => (x.id === r.id ? r : x)));
      return void toast.error(res.error);
    }
    setList((l) => l.map((x) => (x.id === r.id ? toView(res.data.reminder) : x)));
    toast(enabled ? `${r.title} is on` : `${r.title} is off`);
  }

  const builtins = list.filter((r) => r.systemKey).sort((a, b) => BUILTIN_ORDER.indexOf(a.systemKey!) - BUILTIN_ORDER.indexOf(b.systemKey!));
  const custom = list.filter((r) => !r.systemKey);
  const item = (r: ReminderView) => (
    <li key={r.id} className="flex min-h-16 items-center justify-between gap-4 py-3">
      <button type="button" onClick={() => setEditing(r)} className="min-w-0 flex-1 text-left">
        <span className={cn("block", !r.enabled && "text-muted-foreground")}>{r.title}</span>
        <span className="text-label text-muted-foreground tabular-nums">
          {scheduleLabel(r)} · {whoLabel(r)}
        </span>
      </button>
      <Switch checked={r.enabled} onCheckedChange={(v) => void toggle(r, v)} aria-label={`${r.title} on or off`} />
    </li>
  );

  return (
    <>
      <ul className="divide-y divide-hairline border-y border-hairline">{builtins.map(item)}</ul>

      <div className="mt-10 mb-2 flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-title">Your reminders</h2>
        <TactileButton onClick={() => setEditing("new")} className="tap relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-link">
          <Plus className="size-4" strokeWidth={1.5} />
          Add
        </TactileButton>
      </div>
      {custom.length ? <ul className="divide-y divide-hairline border-y border-hairline">{custom.map(item)}</ul> : <p className="text-sm text-muted-foreground">None yet</p>}

      <AdaptiveSheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <ReminderForm
            key={editing === "new" ? "new" : editing.id}
            reminder={editing === "new" ? null : editing}
            today={today}
            onDone={(next) => {
              if (next) setList(next);
              setEditing(null);
              router.refresh();
            }}
            list={list}
          />
        )}
      </AdaptiveSheet>
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toView = (r: any): ReminderView => ({ ...r, nextTriggerAt: new Date(r.nextTriggerAt).toISOString() });

const field = "w-full rounded-lg border border-input bg-surface px-3 text-sm";

function ReminderForm({
  reminder,
  list,
  today,
  onDone,
}: {
  reminder: ReminderView | null;
  list: ReminderView[];
  today: string;
  onDone: (next?: ReminderView[]) => void;
}) {
  const builtin = Boolean(reminder?.systemKey);
  const [title, setTitle] = useState(reminder?.title ?? "");
  const [note, setNote] = useState(reminder?.note ?? "");
  const [repeat, setRepeat] = useState<CustomSchedule>(
    reminder && REPEAT.some((x) => x.value === reminder.scheduleType) ? (reminder.scheduleType as CustomSchedule) : "DAILY",
  );
  const [time, setTime] = useState(reminder?.timeOfDay ?? "18:00");
  const [interval, setInterval] = useState(String(reminder?.intervalValue ?? (reminder?.scheduleType === "FEED_GAP_HOURS" ? 3 : 7)));
  const [date, setDate] = useState(reminder ? localDay(reminder.nextTriggerAt, reminder.timezone) : today);
  const [who, setWho] = useState<Who>(reminder ? whoOf(reminder) : "BOTH");
  const [pending, start] = useSubmitTransition();

  const type = builtin ? reminder!.scheduleType : repeat;
  const usesTime = type !== "FEED_GAP_HOURS";
  const usesInterval = type === "INTERVAL_DAYS" || type === "FEED_GAP_HOURS";
  const usesDate = !builtin && (type === "ONCE" || type === "WEEKLY" || type === "INTERVAL_DAYS");

  function save() {
    start(async () => {
      const body = {
        title,
        note,
        ...(builtin ? {} : { scheduleType: repeat, category: "CUSTOM" }),
        ...(usesTime ? { timeOfDay: time } : {}),
        ...(usesInterval ? { intervalValue: Number(interval) } : {}),
        ...(usesDate ? { startDate: date } : {}),
        notifyMom: who !== "DAD",
        notifyDad: who !== "MOM",
        ...(reminder ? {} : { enabled: true }),
      };
      const res = reminder ? await send(`/api/reminders/${reminder.id}`, "PATCH", body) : await send("/api/reminders", "POST", body);
      if (!res.ok) return void toast.error(res.error);
      const view = toView(res.data.reminder);
      toast(reminder ? "Saved" : `Added ${view.title}`);
      onDone(reminder ? list.map((r) => (r.id === view.id ? view : r)) : [...list, view]);
    });
  }

  function remove() {
    if (!reminder) return;
    start(async () => {
      const res = await send(`/api/reminders/${reminder.id}`, "DELETE");
      if (!res.ok) return void toast.error(res.error);
      toast(`Removed ${reminder.title}`);
      onDone(list.filter((r) => r.id !== reminder.id));
    });
  }

  return (
    <div className="grid gap-5 px-5 pt-5 pb-6">
      <div>
        <AdaptiveSheetTitle className="font-serif text-title font-normal">{reminder ? reminder.title : "New reminder"}</AdaptiveSheetTitle>
        <AdaptiveSheetDescription className="mt-1 text-sm text-muted-foreground">
          {reminder ? scheduleLabel(reminder) : "For Mom, Dad or both"}
        </AdaptiveSheetDescription>
      </div>

      <label className="block">
        <span className="mb-2 block text-label font-medium">Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Iron drops" className={cn(field, "h-11")} />
      </label>
      {(!builtin || reminder?.note) && (
        <label className="block">
          <span className="mb-2 block text-label font-medium">
            Message <span className="font-normal text-muted-foreground">optional</span>
          </span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} placeholder="After the morning feed" className={cn(field, "h-11")} />
        </label>
      )}

      {!builtin && <Segmented label="Repeat" value={repeat} onChange={setRepeat} options={REPEAT} />}

      <div className="grid grid-cols-2 gap-3">
        {usesDate && (
          <label className="block">
            <span className="mb-2 block text-label font-medium">{type === "ONCE" ? "On" : "Starting"}</span>
            <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value || today)} className={cn(field, "h-11 tabular-nums")} />
          </label>
        )}
        {usesTime && (
          <label className="block">
            <span className="mb-2 block text-label font-medium">At</span>
            <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} className={cn(field, "h-11 tabular-nums")} />
          </label>
        )}
        {usesInterval && (
          <label className="block">
            <span className="mb-2 block text-label font-medium">{type === "FEED_GAP_HOURS" ? "Gap in hours" : "Every how many days"}</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={type === "FEED_GAP_HOURS" ? 12 : 365}
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              className={cn(field, "h-11 tabular-nums")}
            />
          </label>
        )}
      </div>

      <div>
        <span className="mb-2 block text-label font-medium">Remind</span>
        <Segmented label="Remind" value={who} onChange={setWho} options={WHO} />
      </div>

      {type === "FEED_GAP_HOURS" && <p className="text-label text-muted-foreground">Never during quiet hours. One alert per gap.</p>}

      <Button type="button" onClick={save} disabled={pending} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        {reminder ? "Save" : "Add reminder"}
      </Button>
      {reminder && !builtin && (
        <Button type="button" variant="ghost" onClick={remove} disabled={pending} className="-mt-2 text-muted-foreground">
          Remove reminder
        </Button>
      )}
    </div>
  );
}
