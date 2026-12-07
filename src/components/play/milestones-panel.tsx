"use client";

import { Check, Loader2, Mic } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { setMilestone } from "@/app/(app)/play/actions";
import { Chips, Segmented, SourceBadge } from "@/components/feeding/shared";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { Rolling } from "@/components/motion/rolling";
import { Button } from "@/components/ui/button";
import { DEV_SOURCES, PILLARS, PILLAR_LABEL, PILLAR_SHORT, type Pillar } from "@/data/dev-sources";
import { MILESTONES, MILESTONE_AGES, ageLabel, focusAge, type DevMilestone } from "@/data/milestones";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { field, monthsOld, useLocalDay } from "./shared";
import type { MilestoneStateValue, ParentLabel, ProgressView } from "./types";
import { useSubmitTransition } from "@/lib/use-submit-guard";
import { usePronouns } from "@/components/profile/pronouns-context";
import { cap } from "@/lib/pronouns";

const NEXT: Record<MilestoneStateValue, MilestoneStateValue> = { NOT_YET: "EMERGING", EMERGING: "OBSERVED", OBSERVED: "NOT_YET" };
const STATE_LABEL: Record<MilestoneStateValue, string> = { NOT_YET: "Not yet", EMERGING: "Emerging", OBSERVED: "Observed" };
const STATES = (["NOT_YET", "EMERGING", "OBSERVED"] as const).map((v) => ({ value: v, label: STATE_LABEL[v] }));

const fmtDay = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

/** The three calm states: an empty ring, a half moon, a full lavender dot. */
function StateMark({ status }: { status: MilestoneStateValue }) {
  return (
    <span className="relative flex size-7 items-center justify-center rounded-full border border-border">
      <motion.span
        className="absolute inset-0 rounded-full bg-lavender"
        initial={false}
        animate={{
          scale: status === "NOT_YET" ? 0 : 1,
          clipPath: status === "EMERGING" ? "inset(0 50% 0 0)" : "inset(0 0% 0 0)",
        }}
        transition={spring.press}
      />
      <AnimatePresence>
        {status === "OBSERVED" && (
          <motion.span key="c" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={spring.press} className="relative text-accent-foreground dark:text-background">
            <Check className="size-4" strokeWidth={2} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function MilestonesPanel({
  dob,
  progress,
  photos,
  audios,
  me,
}: {
  dob: string;
  progress: ProgressView[];
  photos: { id: string }[];
  audios: { id: string; title: string }[];
  me: ParentLabel;
}) {
  const pro = usePronouns();
  const day = useLocalDay();
  const months = day ? monthsOld(dob, day) : null;
  const [age, setAge] = useState<number | null>(null);
  const shown = age ?? (months == null ? null : focusAge(months));
  const [rows, setRows] = useState(() => new Map(progress.map((p) => [p.code, p])));
  const [editing, setEditing] = useState<DevMilestone | null>(null);

  const list = useMemo(() => (shown == null ? [] : MILESTONES.filter((m) => m.byMonths === shown)), [shown]);
  if (shown == null) return <div className="min-h-96" />;

  const statusOf = (code: string): MilestoneStateValue => rows.get(code)?.status ?? "NOT_YET";

  function put(view: ProgressView) {
    setRows((r) => new Map(r).set(view.code, view));
  }

  async function cycle(m: DevMilestone) {
    const before = rows.get(m.code);
    const status = NEXT[statusOf(m.code)];
    const today = day ?? new Date().toISOString().slice(0, 10);
    put({
      code: m.code,
      status,
      observedDate: status === "OBSERVED" ? (before?.observedDate ?? today) : null,
      photoId: before?.photoId ?? null,
      audio: before?.audio ?? null,
      notes: before?.notes ?? null,
      by: me,
    });
    const r = await setMilestone({ milestoneCode: m.code, status, observedDate: status === "OBSERVED" ? (before?.observedDate ?? today) : null });
    if (!r.ok) {
      toast.error(r.error);
      setRows((x) => {
        const n = new Map(x);
        if (before) n.set(m.code, before);
        else n.delete(m.code);
        return n;
      });
    }
  }

  return (
    <div className="grid gap-10">
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-title">By {ageLabel(shown)}</h2>
          {months != null && <span className="text-label text-muted-foreground">{cap(pro.they)} {pro.is} {months === 1 ? "1 month" : `${months} months`}</span>}
        </div>
        <Chips
          label="Checklist age"
          value={String(shown)}
          onChange={(v) => v && setAge(Number(v))}
          options={MILESTONE_AGES.map((a) => ({ value: String(a), label: a === 12 ? "1 yr" : `${a} mo` }))}
        />

        <dl className="mt-6 grid grid-cols-2 gap-y-4 sm:flex sm:divide-x sm:divide-hairline">
          {PILLARS.map((p) => {
            const of = list.filter((m) => m.pillar === p);
            const seen = of.filter((m) => statusOf(m.code) === "OBSERVED").length;
            return (
              <div key={p} className="sm:px-6 sm:first:pl-0">
                <dt className="text-label text-muted-foreground">{PILLAR_SHORT[p]}</dt>
                <dd className="mt-0.5 font-serif text-title">
                  <Rolling value={seen} />
                  <span className="text-muted-foreground"> / {of.length}</span>
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      {PILLARS.map((p) => {
        const of = list.filter((m) => m.pillar === p);
        if (!of.length) return null;
        return (
          <section key={p} className="border-t border-hairline pt-6">
            <h3 className="mb-3 font-serif text-lg">{PILLAR_LABEL[p as Pillar]}</h3>
            <ul className="divide-y divide-hairline">
              {of.map((m) => {
                const row = rows.get(m.code);
                const status = statusOf(m.code);
                return (
                  <li key={m.code} className="flex items-center gap-3 py-3">
                    <motion.button
                      type="button"
                      onClick={() => void cycle(m)}
                      whileTap={{ scale: 0.88 }}
                      transition={spring.press}
                      aria-label={`${m.title}: ${STATE_LABEL[status]}. Tap for ${STATE_LABEL[NEXT[status]]}`}
                      className="-m-1.5 shrink-0 rounded-full p-1.5"
                    >
                      <StateMark status={status} />
                    </motion.button>
                    <button type="button" onClick={() => setEditing(m)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.9375rem] leading-snug">{m.title}</span>
                        <span className="text-label text-muted-foreground tabular-nums">
                          {STATE_LABEL[status]}
                          {status === "OBSERVED" && row?.observedDate && `, ${fmtDay(row.observedDate)}`}
                          {row && status !== "NOT_YET" && ` · ${row.by}`}
                          {row?.audio && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 align-middle">
                              <Mic className="size-3" strokeWidth={1.5} aria-hidden />
                              <span className="sr-only">with a recording</span>
                            </span>
                          )}
                        </span>
                      </span>
                      {row?.photoId && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/media/${row.photoId}?thumb=1`} alt="" className="size-12 shrink-0 rounded-lg object-cover" loading="lazy" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <footer className="border-t border-hairline pt-6 text-label text-muted-foreground">
        <p>
          These are things most children do by each age. Many do them earlier or a little later, and &ldquo;not yet&rdquo; is common. If
          something worries you, mention it at the next check-up.
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4">
          <SourceBadge {...DEV_SOURCES.cdcIndex} />
          <SourceBadge {...DEV_SOURCES.pwSensory} />
        </p>
      </footer>

      <AdaptiveSheet open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <MilestoneForm
            key={editing.code}
            m={editing}
            row={rows.get(editing.code)}
            photos={photos}
            audios={audios}
            dob={dob}
            today={day ?? new Date().toISOString().slice(0, 10)}
            onSaved={(v) => {
              put({ ...v, by: me });
              setEditing(null);
            }}
          />
        )}
      </AdaptiveSheet>
    </div>
  );
}

function MilestoneForm({
  m,
  row,
  photos,
  audios,
  dob,
  today,
  onSaved,
}: {
  m: DevMilestone;
  row: ProgressView | undefined;
  photos: { id: string }[];
  audios: { id: string; title: string }[];
  dob: string;
  today: string;
  onSaved: (v: Omit<ProgressView, "by">) => void;
}) {
  const [status, setStatus] = useState<MilestoneStateValue>(row?.status ?? "OBSERVED");
  const [date, setDate] = useState(row?.observedDate ?? today);
  const [photoId, setPhotoId] = useState<string | null>(row?.photoId ?? null);
  const [audioId, setAudioId] = useState<string | null>(row?.audio?.id ?? null);
  const [notes, setNotes] = useState(row?.notes ?? "");
  const [pending, start] = useSubmitTransition();

  function save() {
    start(async () => {
      const r = await setMilestone({
        milestoneCode: m.code,
        status,
        observedDate: status === "OBSERVED" ? date : null,
        linkedPhotoId: photoId,
        linkedAudioId: audioId,
        notes,
      });
      if (!r.ok) return void toast.error(r.error);
      toast(status === "OBSERVED" ? "Saved to milestones" : "Saved");
      onSaved({
        code: m.code,
        status,
        observedDate: status === "OBSERVED" ? date : null,
        photoId,
        audio: audioId ? { id: audioId, title: audios.find((a) => a.id === audioId)?.title ?? "" } : null,
        notes: notes || null,
      });
    });
  }

  return (
    <div className="grid gap-5 px-5 pt-5 pb-6">
      <div>
        <AdaptiveSheetTitle className="font-serif text-title font-normal">{m.title}</AdaptiveSheetTitle>
        <AdaptiveSheetDescription className="mt-1 text-sm text-muted-foreground">
          {PILLAR_LABEL[m.pillar]} · by {ageLabel(m.byMonths)}
        </AdaptiveSheetDescription>
        <SourceBadge source={m.source} sourceUrl={m.sourceUrl} className="mt-1" />
      </div>

      <Segmented label="State" value={status} onChange={setStatus} options={STATES} />

      <AnimatePresence initial={false}>
        {status === "OBSERVED" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring.gentle}
            className="grid gap-5 overflow-hidden"
          >
            <label className="block">
              <span className="mb-2 block text-label font-medium">First seen</span>
              <input type="date" value={date} min={dob} max={today} onChange={(e) => setDate(e.target.value || today)} className={cn(field, "h-11 tabular-nums")} />
            </label>

            <div>
              <span className="mb-2 block text-label font-medium">
                A photo of the moment <span className="font-normal text-muted-foreground">optional</span>
              </span>
              {photos.length ? (
                <div role="radiogroup" aria-label="Photo" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" data-lenis-prevent>
                  {photos.map((p) => {
                    const on = photoId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label="Photo"
                        onClick={() => setPhotoId(on ? null : p.id)}
                        className={cn("relative size-20 shrink-0 overflow-hidden rounded-xl ring-offset-2 ring-offset-background transition-shadow", on && "ring-2 ring-foreground")}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/api/media/${p.id}?thumb=1`} alt="" loading="lazy" className="size-full object-cover" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No photos yet</p>
              )}
            </div>

            <label className="block">
              <span className="mb-2 block text-label font-medium">
                A recording <span className="font-normal text-muted-foreground">optional</span>
              </span>
              {audios.length ? (
                <select value={audioId ?? ""} onChange={(e) => setAudioId(e.target.value || null)} className={cn(field, "h-11")}>
                  <option value="">None</option>
                  {audios.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-sm text-muted-foreground">No recordings yet</p>
              )}
              {audioId && <audio controls preload="none" src={`/api/media/audio/${audioId}`} className="mt-2 w-full" />}
            </label>
          </motion.div>
        )}
      </AnimatePresence>

      <label className="block">
        <span className="mb-2 block text-label font-medium">
          Notes <span className="font-normal text-muted-foreground">optional</span>
        </span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={500} className={cn(field, "py-2")} />
      </label>

      <Button type="button" onClick={save} disabled={pending} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        Save
      </Button>
      {row && <p className="-mt-2 text-center text-label text-muted-foreground">Last updated by {row.by}</p>}
    </div>
  );
}
