"use client";

import { Check, Loader2, Minus, Paperclip } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { toast } from "@/lib/toast";

import { removeAttachment } from "@/app/(app)/health/actions";
import { markVisitGiven, recordDose, resetDose, skipDose, type DoseFormState } from "@/app/(app)/vaccines/actions";
import { Attachments } from "@/components/media/attachments";
import { FilePicker } from "@/components/media/file-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { Textarea } from "@/components/ui/textarea";
import { keepValues } from "@/lib/keep-values";
import { cn } from "@/lib/utils";

import type { DoseView, VisitView } from "./types";
import { useSubmitTransition } from "@/lib/use-submit-guard";

const STATE_TEXT: Record<DoseView["state"], string> = {
  given: "Given",
  skipped: "Skipped",
  overdue: "Overdue",
  due: "Due",
  upcoming: "",
};

function Marker({ state }: { state: VisitView["state"] }) {
  return (
    <span
      aria-hidden
      className={cn(
        "absolute top-1.5 -left-[5px] size-[11px] rounded-full border-2 border-background",
        state === "done" && "bg-sage",
        state === "overdue" && "bg-destructive",
        state === "due" && "bg-amber",
        state === "upcoming" && "bg-border",
      )}
    />
  );
}

function DoseRow({ d, onOpen }: { d: DoseView; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="group flex w-full items-baseline justify-between gap-4 py-2.5 text-left">
        <span className="min-w-0">
          <span className="block group-hover:underline group-hover:underline-offset-4">{d.name}</span>
          <span className="text-label text-muted-foreground">
            {d.dose}
            {d.window && ` · ${d.window}`}
          </span>
        </span>
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 text-label tabular-nums",
            d.state === "given" && "text-muted-foreground",
            d.state === "skipped" && "text-muted-foreground",
            d.state === "overdue" && "text-destructive",
            d.state === "due" && "text-amber-foreground dark:text-amber",
          )}
        >
          {d.attachments.length > 0 && (
            <Paperclip className="mr-1.5 size-3.5 text-muted-foreground" strokeWidth={1.5} aria-label="Has a file" />
          )}
          {d.state === "given" && <Check className="size-3.5 text-sage" strokeWidth={2} />}
          {d.state === "skipped" && <Minus className="size-3.5" strokeWidth={1.5} />}
          {d.state === "given" ? d.givenLabel : STATE_TEXT[d.state]}
        </span>
      </button>
    </li>
  );
}

export function VaccineTimeline({ visits }: { visits: VisitView[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [pending, start] = useSubmitTransition();
  const all = visits.flatMap((v) => v.doses);
  const open = all.find((d) => d.id === openId) ?? null;
  // Keep the last entry on screen while the drawer slides away.
  const [shownId, setShownId] = useState(openId);
  if (openId && openId !== shownId) setShownId(openId);
  const sheetDose = all.find((x) => x.id === shownId) ?? null;

  // Completed visits before the first open one fold into a single line.
  const firstOpen = visits.findIndex((v) => v.state !== "done");
  const foldable = firstOpen === -1 ? visits.length : firstOpen;
  const folded = !showDone && foldable > 1 ? visits.slice(0, foldable) : [];
  const shown = visits.slice(folded.length);

  return (
    <>
      <ol className="relative ml-[5px] border-l border-hairline">
        {folded.length > 0 && (
          <li className="relative pb-8 pl-6">
            <Marker state="done" />
            <button type="button" onClick={() => setShowDone(true)} className="text-left text-sm text-muted-foreground underline-offset-4 hover:underline">
              {folded[0].age} to {folded.at(-1)!.age}: all {folded.reduce((n, v) => n + v.doses.length, 0)} doses recorded
            </button>
          </li>
        )}
        {shown.map((v) => {
          const openDue = v.doses.filter((d) => d.state === "overdue" || d.state === "due").filter((d) => d.due <= new Date().toISOString().slice(0, 10));
          return (
            <li key={v.key} className="relative pb-10 pl-6 last:pb-0">
              <Marker state={v.state} />
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="font-serif text-title">{v.age}</h2>
                <p className="text-label text-muted-foreground tabular-nums">{v.dueLabel}</p>
              </div>
              <ul className="mt-1 divide-y divide-hairline">
                {v.doses.map((d) => (
                  <DoseRow key={d.id} d={d} onOpen={() => setOpenId(d.id)} />
                ))}
              </ul>
              {openDue.length > 1 && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      await markVisitGiven(openDue.map((d) => d.id));
                      toast(`${openDue.length} doses recorded as given on ${v.dueLabel}`);
                    })
                  }
                  className="mt-2 text-sm text-link underline-offset-4 hover:underline disabled:opacity-50"
                >
                  All given on {v.dueLabel}
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <AdaptiveSheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        {sheetDose && <DoseSheet key={sheetDose.id} d={sheetDose} onDone={() => setOpenId(null)} />}
      </AdaptiveSheet>
    </>
  );
}

const inputCls = "h-11 rounded-lg border-input bg-surface shadow-none tabular-nums";
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function DoseSheet({ d, onDone }: { d: DoseView; onDone: () => void }) {
  const [state, action, saving] = useActionState<DoseFormState, FormData>(recordDose, {});
  const [busy, start] = useSubmitTransition();
  useEffect(() => {
    if (state.ok) {
      toast(state.message && state.message !== "Saved" ? state.message : `${d.name}, ${d.dose.toLowerCase()} saved`);
      onDone();
    }
  }, [state, d, onDone]);
  const err = (n: string) => state.errors?.[n]?.[0];
  const t = today();
  const defaultDate = d.administeredAt ?? (d.due < t ? d.due : t);

  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      <AdaptiveSheetTitle className="pr-8 font-serif text-title font-normal">{d.name}</AdaptiveSheetTitle>
      <AdaptiveSheetDescription className="mt-1 text-sm text-muted-foreground tabular-nums">
        {d.dose} · due {d.dueLabel}
        {d.window && <span className="block">{d.window}</span>}
      </AdaptiveSheetDescription>

      <form onSubmit={keepValues(action, saving)} noValidate className="mt-8 grid gap-5">
        <input type="hidden" name="id" value={d.id} />
        <div className="grid gap-2">
          <Label htmlFor="administeredAt" className="text-label font-medium">
            Date given
          </Label>
          <Input id="administeredAt" name="administeredAt" type="date" max={t} defaultValue={defaultDate} className={inputCls} />
          {err("administeredAt") && <p className="text-label text-destructive">{err("administeredAt")}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="clinicName" className="text-label font-medium">
              Clinic <span className="font-normal text-muted-foreground">optional</span>
            </Label>
            <Input id="clinicName" name="clinicName" defaultValue={d.clinicName} className={inputCls} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="batchNumber" className="text-label font-medium">
              Batch <span className="font-normal text-muted-foreground">optional</span>
            </Label>
            <Input id="batchNumber" name="batchNumber" defaultValue={d.batchNumber} className={inputCls} />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="notes" className="text-label font-medium">
            Notes <span className="font-normal text-muted-foreground">optional</span>
          </Label>
          <Textarea id="notes" name="notes" rows={3} defaultValue={d.notes} placeholder="A little fussy that evening" className="rounded-lg border-input bg-surface shadow-none" />
        </div>
        {d.attachments.length > 0 && (
          <Attachments
            items={d.attachments}
            busy={busy}
            onRemove={(id) => start(async () => { await removeAttachment(id); toast("File removed"); })}
          />
        )}
        <FilePicker error={state.errors?.files?.[0]} label="Attach a photo of the vaccine card" />
        <Button type="submit" disabled={saving} className="mt-2 h-12 w-full rounded-full text-[0.9375rem]">
          {saving && <Loader2 className="animate-spin" strokeWidth={1.5} />}
          {d.state === "given" ? "Save changes" : "Mark as given"}
        </Button>
      </form>

      <div className="mt-6 flex justify-center gap-6 text-sm">
        {d.state === "given" || d.state === "skipped" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => start(async () => { await resetDose(d.id); toast("Marked as not given"); onDone(); })}
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Mark as not given
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => start(async () => { await skipDose(d.id); toast("Dose skipped"); onDone(); })}
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Skip this dose
          </button>
        )}
      </div>
    </div>
  );
}
