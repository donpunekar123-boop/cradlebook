"use client";

import { Paperclip } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "@/lib/toast";

import { attachFiles, deleteHealthEntry, finishMedication, removeAttachment, type AttachState } from "@/app/(app)/health/actions";
import { LocalTime } from "@/components/dashboard/local-time";
import { Attachments } from "@/components/media/attachments";
import { FilePicker } from "@/components/media/file-picker";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { keepValues } from "@/lib/keep-values";
import { tempTone } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { HealthEntryView } from "./types";
import { useSubmitTransition } from "@/lib/use-submit-guard";

function Reading({ c }: { c: number }) {
  const tone = tempTone(c);
  return (
    <span
      className={cn(
        "tabular-nums",
        tone === "warm" && "text-amber-foreground dark:text-amber",
        (tone === "fever" || tone === "high") && "text-destructive",
      )}
    >
      {c.toFixed(1)} °C
    </span>
  );
}

function Title({ e }: { e: HealthEntryView }) {
  if (e.temperatureC == null) return <>{e.title}</>;
  const reading = `${e.temperatureC.toFixed(1)} °C`;
  return (
    <>
      <Reading c={e.temperatureC} />
      {e.title !== reading && <span className="ml-2">{e.title}</span>}
    </>
  );
}

export function HealthList({ entries }: { entries: HealthEntryView[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = entries.find((e) => e.id === openId) ?? null;
  // Keep the last entry on screen while the drawer slides away.
  const [shownId, setShownId] = useState(openId);
  if (openId && openId !== shownId) setShownId(openId);
  const shown = entries.find((x) => x.id === shownId) ?? null;
  return (
    <>
      <ol className="divide-y divide-hairline border-t border-hairline">
        {entries.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => setOpenId(e.id)}
              className="grid w-full grid-cols-[6.5rem_1fr] gap-4 py-4 text-left sm:grid-cols-[9rem_1fr]"
            >
              <span className="text-label text-muted-foreground tabular-nums">
                <LocalTime iso={e.at} className="block" />
                {e.kind}
              </span>
              <span className="min-w-0">
                <span className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0">
                    <Title e={e} />
                    {e.medication?.current && <span className="ml-2 text-label text-sage-foreground dark:text-sage">Current</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-label text-muted-foreground">
                    {e.attachments.length > 0 && (
                      <span className="flex items-center gap-1 tabular-nums" aria-label={`${e.attachments.length} attached`}>
                        <Paperclip className="size-3.5" strokeWidth={1.5} />
                        {e.attachments.length}
                      </span>
                    )}
                    {e.author}
                  </span>
                </span>
                {e.details.length > 0 && (
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">{e.details.map((d) => d.value).join(" · ")}</span>
                )}
                {e.description && <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{e.description}</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <AdaptiveSheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        {shown && <EntrySheet key={shown.id} e={shown} onClose={() => setOpenId(null)} />}
      </AdaptiveSheet>
    </>
  );
}

function EntrySheet({ e, onClose }: { e: HealthEntryView; onClose: () => void }) {
  const [formKey, setFormKey] = useState(0);
  const [state, action, uploading] = useActionState<AttachState, FormData>(async (prev, fd) => {
    const result = await attachFiles(prev, fd);
    if (result.ok) {
      toast(result.message);
      setFormKey((k) => k + 1); // a fresh picker
    }
    return result;
  }, {});
  const [busy, start] = useSubmitTransition();
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
      <AdaptiveSheetTitle className="pr-8 font-serif text-title font-normal">
        <Title e={e} />
      </AdaptiveSheetTitle>
      <AdaptiveSheetDescription className="mt-1 text-sm text-muted-foreground tabular-nums">
        {e.kind} · <LocalTime iso={e.at} />
        {e.author && ` · ${e.author}`}
      </AdaptiveSheetDescription>

      {e.details.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-hairline pt-5">
          {e.details.map((d) => (
            <div key={d.term}>
              <dt className="text-label text-muted-foreground">{d.term}</dt>
              <dd className="mt-0.5 text-sm">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {e.description && <p className="mt-6 text-sm whitespace-pre-line">{e.description}</p>}

      {e.medication?.current && (
        <button
          type="button"
          disabled={busy}
          onClick={() => start(async () => { await finishMedication(e.id); toast("Marked as finished"); })}
          className="mt-5 w-fit text-sm text-link underline-offset-4 hover:underline"
        >
          Finished this course
        </button>
      )}

      <section className="mt-8 border-t border-hairline pt-5">
        <h3 className="mb-3 text-label text-muted-foreground">Files</h3>
        <Attachments
          items={e.attachments}
          busy={busy}
          onRemove={(id) => start(async () => { await removeAttachment(id); toast("File removed"); })}
        />
        <form key={formKey} onSubmit={keepValues(action, uploading)} className={cn("grid gap-3", e.attachments.length > 0 && "mt-4")}>
          <input type="hidden" name="target" value="health" />
          <input type="hidden" name="id" value={e.id} />
          <FilePicker error={state.error} autoSubmit pending={uploading} />
        </form>
      </section>

      <div className="mt-auto flex justify-center pt-10 text-sm">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (!confirming) return setConfirming(true);
            start(async () => {
              await deleteHealthEntry(e.id);
              toast("Entry deleted");
              onClose();
            });
          }}
          className={cn("underline-offset-4 hover:underline", confirming ? "text-destructive" : "text-muted-foreground")}
        >
          {confirming ? "Tap again to delete, with its files" : "Delete entry"}
        </button>
      </div>
    </div>
  );
}
