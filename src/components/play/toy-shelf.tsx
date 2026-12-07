"use client";

import { Check, Loader2, Plus, RefreshCcw } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import { toast } from "@/lib/toast";

import { addToy, editToy, removeToy, rotateShelf } from "@/app/(app)/play/actions";
import { Chips, Segmented } from "@/components/feeding/shared";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { TactileButton } from "@/components/glass/tactile";
import { Rolling } from "@/components/motion/rolling";
import { Button } from "@/components/ui/button";
import { Asset3D } from "@/components/visual/asset-3d";
import { PILLARS, PILLAR_ASSET, PILLAR_LABEL, type Pillar } from "@/data/dev-sources";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { field, PillarBadge } from "./shared";
import type { ToyStatusValue, ToyView } from "./types";
import { useSubmitTransition } from "@/lib/use-submit-guard";

const SHELF_TARGET = 6;
const ROTATE_AFTER_DAYS = 14;
const DAY = 86_400_000;

const noop = () => () => {};
const useNowMs = () => useSyncExternalStore(noop, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);

const daysOut = (t: ToyView, now: number) => (t.lastRotatedAt ? Math.floor((now - new Date(t.lastRotatedAt).getTime()) / DAY) : null);
const isStale = (t: ToyView, now: number | null) => t.status === "ON_SHELF" && now != null && (daysOut(t, now) ?? ROTATE_AFTER_DAYS) >= ROTATE_AFTER_DAYS;

const STATUS_OPTIONS = [
  { value: "ON_SHELF", label: "On shelf" },
  { value: "STORED", label: "Stored" },
  { value: "OUTGROWN", label: "Outgrown" },
] as const;
const PILLAR_OPTIONS = PILLARS.map((p) => ({ value: p, label: PILLAR_LABEL[p] }));

export function ToyShelf({ toys: initial }: { toys: ToyView[] }) {
  const now = useNowMs();
  const [toys, setToys] = useState(initial);
  const [editing, setEditing] = useState<ToyView | "new" | null>(null);
  const [rotating, setRotating] = useState(false);

  const shelf = toys.filter((t) => t.status === "ON_SHELF");
  const stored = toys.filter((t) => t.status === "STORED");
  const outgrown = toys.filter((t) => t.status === "OUTGROWN");
  const stale = shelf.filter((t) => isStale(t, now));

  function applyRotation(out: string[], inn: string[]) {
    const at = new Date().toISOString();
    setToys((list) =>
      list.map((t) =>
        out.includes(t.id) ? { ...t, status: "STORED", lastRotatedAt: at } : inn.includes(t.id) ? { ...t, status: "ON_SHELF", lastRotatedAt: at } : t,
      ),
    );
  }

  const row = (t: ToyView) => {
    const d = now == null ? null : daysOut(t, now);
    return (
      <motion.li key={t.id} layoutId={`toy-${t.id}`} layout transition={spring.gentle} className="border-b border-hairline last:border-b-0">
        <button type="button" onClick={() => setEditing(t)} className="flex w-full items-center gap-3 py-3 text-left">
          <Asset3D name={PILLAR_ASSET[t.pillar]} size={32} />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{t.name}</span>
            <span className="text-label text-muted-foreground tabular-nums">
              {[t.brandOrSource, t.ageRangeMonths].filter(Boolean).join(" · ")}
            </span>
          </span>
          {t.status === "ON_SHELF" && d != null && (
            <span className={cn("shrink-0 text-label tabular-nums", isStale(t, now) ? "text-amber-foreground dark:text-amber" : "text-muted-foreground")}>
              {d === 0 ? "Out today" : `Out ${d} ${d === 1 ? "day" : "days"}`}
            </span>
          )}
        </button>
      </motion.li>
    );
  };

  return (
    <div className="grid gap-10">
      <LayoutGroup>
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-title">On the shelf</h2>
            <span className="text-label text-muted-foreground tabular-nums">
              <Rolling value={shelf.length} /> of {SHELF_TARGET}
            </span>
          </div>
          <p className="mb-3 text-label text-muted-foreground">Five or six toys out at a time is plenty. Swap them every couple of weeks.</p>
          {shelf.length ? <ul>{shelf.map(row)}</ul> : <p className="text-sm text-muted-foreground">Nothing on the shelf</p>}

          <div className="mt-5 flex flex-wrap gap-3">
            <TactileButton
              onClick={() => setRotating(true)}
              disabled={!shelf.length && !stored.length}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              <RefreshCcw className="size-4" strokeWidth={1.5} />
              Rotate shelf
              {stale.length > 0 && <span className="tabular-nums opacity-80">· {stale.length} ready</span>}
            </TactileButton>
            <TactileButton onClick={() => setEditing("new")} className="glass-rim inline-flex h-11 items-center gap-2 rounded-full bg-surface px-5 text-sm font-medium">
              <Plus className="size-4" strokeWidth={1.5} />
              Add a toy
            </TactileButton>
          </div>
        </section>

        <section className="border-t border-hairline pt-6">
          <h2 className="mb-2 font-serif text-title">In storage</h2>
          {stored.length ? <ul>{stored.map(row)}</ul> : <p className="text-sm text-muted-foreground">Nothing in storage</p>}
        </section>

        {outgrown.length > 0 && (
          <section className="border-t border-hairline pt-6">
            <h2 className="mb-2 font-serif text-lg text-muted-foreground">Outgrown</h2>
            <ul>{outgrown.map(row)}</ul>
          </section>
        )}
      </LayoutGroup>

      <AdaptiveSheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <ToyForm
            key={editing === "new" ? "new" : editing.id}
            toy={editing === "new" ? null : editing}
            onDone={(next) => {
              if (next) setToys(next(toys));
              setEditing(null);
            }}
          />
        )}
      </AdaptiveSheet>

      <AdaptiveSheet open={rotating} onOpenChange={setRotating}>
        {rotating && (
          <RotateForm
            shelf={shelf}
            stored={stored}
            now={now}
            onDone={(out, inn) => {
              setRotating(false);
              if (out.length || inn.length) {
                applyRotation(out, inn);
              }
            }}
          />
        )}
      </AdaptiveSheet>
    </div>
  );
}

function ToyForm({ toy, onDone }: { toy: ToyView | null; onDone: (update?: (list: ToyView[]) => ToyView[]) => void }) {
  const [name, setName] = useState(toy?.name ?? "");
  const [brand, setBrand] = useState(toy?.brandOrSource ?? "");
  const [pillar, setPillar] = useState<Pillar | null>(toy?.pillar ?? null);
  const [ages, setAges] = useState(toy?.ageRangeMonths ?? "");
  const [status, setStatus] = useState<ToyStatusValue>(toy?.status ?? "STORED");
  const [notes, setNotes] = useState(toy?.notes ?? "");
  const [pending, start] = useSubmitTransition();

  function save() {
    if (!pillar) return void toast.error("Choose what it helps with");
    start(async () => {
      const input = { name, brandOrSource: brand, pillar, ageRangeMonths: ages, status, notes };
      const r = toy ? await editToy(toy.id, input) : await addToy(input);
      if (!r.ok) return void toast.error(r.error);
      toast(toy ? "Saved" : `Added ${name.trim()}`);
      const at = new Date().toISOString();
      const view: ToyView = {
        id: toy?.id ?? r.id!,
        name: name.trim(),
        brandOrSource: brand.trim() || null,
        pillar,
        ageRangeMonths: ages.trim(),
        status,
        notes: notes.trim() || null,
        lastRotatedAt: toy && toy.status === status ? toy.lastRotatedAt : status === "ON_SHELF" || toy ? at : null,
      };
      onDone((list) => (toy ? list.map((t) => (t.id === toy.id ? view : t)) : [...list, view]));
    });
  }

  function remove() {
    if (!toy) return;
    start(async () => {
      const r = await removeToy(toy.id);
      if (!r.ok) return void toast.error(r.error);
      toast(`Removed ${toy.name}`);
      onDone((list) => list.filter((t) => t.id !== toy.id));
    });
  }

  return (
    <div className="grid gap-5 px-5 pt-5 pb-6">
      <AdaptiveSheetTitle className="font-serif text-title font-normal">{toy ? toy.name : "Add a toy"}</AdaptiveSheetTitle>
      <AdaptiveSheetDescription className="sr-only">Name, source, what it helps with and where it is</AdaptiveSheetDescription>

      <label className="block">
        <span className="mb-2 block text-label font-medium">Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Wooden stacking rings" className={cn(field, "h-11")} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-2 block text-label font-medium">
            From <span className="font-normal text-muted-foreground">optional</span>
          </span>
          <input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={60} placeholder="Shop or gift" className={cn(field, "h-11")} />
        </label>
        <label className="block">
          <span className="mb-2 block text-label font-medium">Ages</span>
          <input value={ages} onChange={(e) => setAges(e.target.value)} maxLength={20} placeholder="6–9m" className={cn(field, "h-11 tabular-nums")} />
        </label>
      </div>
      <div>
        <span className="mb-2 block text-label font-medium">Helps with</span>
        <Chips label="Helps with" value={pillar} onChange={setPillar} options={PILLAR_OPTIONS} />
      </div>
      <div>
        <span className="mb-2 block text-label font-medium">Where it is</span>
        <Segmented label="Where it is" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
      </div>
      <label className="block">
        <span className="mb-2 block text-label font-medium">
          Notes <span className="font-normal text-muted-foreground">optional</span>
        </span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={300} className={cn(field, "py-2")} />
      </label>

      <Button type="button" onClick={save} disabled={pending} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        {toy ? "Save" : "Add toy"}
      </Button>
      {toy && (
        <Button type="button" variant="ghost" onClick={remove} disabled={pending} className="-mt-2 text-muted-foreground">
          Remove toy
        </Button>
      )}
    </div>
  );
}

/** Suggest what goes back to storage (out 14+ days) and what comes out (same skill, stored longest). */
function suggest(shelf: ToyView[], stored: ToyView[], now: number | null) {
  const out = shelf.filter((t) => isStale(t, now));
  const byAge = [...stored].sort((a, b) => (a.lastRotatedAt ?? "").localeCompare(b.lastRotatedAt ?? ""));
  const inn: ToyView[] = [];
  for (const o of out) {
    const match = byAge.find((s) => s.pillar === o.pillar && !inn.includes(s)) ?? byAge.find((s) => !inn.includes(s));
    if (match) inn.push(match);
  }
  // Fill the shelf back up to its target from storage.
  const room = SHELF_TARGET - (shelf.length - out.length) - inn.length;
  for (const s of byAge) {
    if (inn.length >= room + out.length) break;
    if (!inn.includes(s)) inn.push(s);
  }
  return { out: out.map((t) => t.id), inn: inn.map((t) => t.id) };
}

function RotateForm({
  shelf,
  stored,
  now,
  onDone,
}: {
  shelf: ToyView[];
  stored: ToyView[];
  now: number | null;
  onDone: (out: string[], inn: string[]) => void;
}) {
  const initial = suggest(shelf, stored, now);
  const [out, setOut] = useState<string[]>(initial.out);
  const [inn, setInn] = useState<string[]>(initial.inn);
  const [pending, start] = useSubmitTransition();
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  function confirm() {
    start(async () => {
      const r = await rotateShelf({ out, in: inn });
      if (!r.ok) return void toast.error(r.error);
      toast(`Shelf rotated · ${out.length} to storage, ${inn.length} onto the shelf`);
      onDone(out, inn);
    });
  }

  const pick = (t: ToyView, on: boolean, flip: () => void, stale?: boolean) => (
    <li key={t.id}>
      <button type="button" role="checkbox" aria-checked={on} onClick={flip} className="flex w-full items-center gap-3 py-2.5 text-left">
        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors", on ? "border-foreground bg-foreground text-background" : "border-border")}>
          {on && <Check className="size-3.5" strokeWidth={2} />}
        </span>
        <span className="min-w-0 flex-1 truncate">{t.name}</span>
        <PillarBadge pillar={t.pillar} />
        {stale && <span className="text-label text-amber-foreground dark:text-amber">{ROTATE_AFTER_DAYS}+ days</span>}
      </button>
    </li>
  );

  const after = shelf.length - out.length + inn.length;
  return (
    <div className="grid gap-5 px-5 pt-5 pb-6">
      <div className="flex items-center gap-3">
        <Asset3D name="teddy-bear" size={40} />
        <div>
          <AdaptiveSheetTitle className="font-serif text-title font-normal">Rotate shelf</AdaptiveSheetTitle>
          <AdaptiveSheetDescription className="text-sm text-muted-foreground tabular-nums">
            {after} on the shelf afterwards
          </AdaptiveSheetDescription>
        </div>
      </div>

      <div>
        <h3 className="mb-1 text-label font-medium">Back to storage</h3>
        {shelf.length ? (
          <ul className="divide-y divide-hairline">{shelf.map((t) => pick(t, out.includes(t.id), () => toggle(out, setOut, t.id), isStale(t, now)))}</ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing on the shelf</p>
        )}
      </div>
      <div>
        <h3 className="mb-1 text-label font-medium">Out onto the shelf</h3>
        {stored.length ? (
          <ul className="divide-y divide-hairline">{stored.map((t) => pick(t, inn.includes(t.id), () => toggle(inn, setInn, t.id)))}</ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing in storage</p>
        )}
      </div>

      <Button type="button" onClick={confirm} disabled={pending || (!out.length && !inn.length)} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        Swap toys
      </Button>
    </div>
  );
}
