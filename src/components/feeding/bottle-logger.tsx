"use client";

import { Loader2, Minus, Plus } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { toast } from "@/lib/toast";

import { logMilkFeed, removeMilkFeed } from "@/app/(app)/feeding/actions";
import { TactileButton } from "@/components/glass/tactile";
import { Button } from "@/components/ui/button";
import { useUnits } from "@/components/units/units-store";
import { BOTTLE_PRESETS_ML, BOTTLE_PRESETS_OZ } from "@/data/feeding-guide";
import { loggedToast } from "@/lib/undo-toast";
import { cn } from "@/lib/utils";

import { displayToMl, roving, Segmented, useWhen, volumeUnit, WhenPicker } from "./shared";
import { useSubmitTransition } from "@/lib/use-submit-guard";

const KINDS = [
  { value: "BOTTLE_BREASTMILK", label: "Breast milk" },
  { value: "BOTTLE_FORMULA", label: "Formula" },
  { value: "MIXED", label: "Mixed" },
] as const;
type Kind = (typeof KINDS)[number]["value"];

const KIND_KEY = "cradlebook.bottle-kind";
const rememberedKind = (): Kind => {
  try {
    const v = localStorage.getItem(KIND_KEY);
    return KINDS.some((k) => k.value === v) ? (v as Kind) : "BOTTLE_BREASTMILK";
  } catch {
    return "BOTTLE_BREASTMILK";
  }
};

const noop = () => () => {};

/** Presets, a fine-tune stepper, and one tap to save. */
export function BottleLogger({ onDone, idPrefix = "bottle" }: { onDone?: () => void; idPrefix?: string }) {
  const units = useUnits();
  const presets = units === "METRIC" ? BOTTLE_PRESETS_ML : BOTTLE_PRESETS_OZ;
  const step = units === "METRIC" ? 10 : 0.5;
  const max = units === "METRIC" ? 600 : 20;
  const [amount, setAmount] = useState<number | null>(null);
  // The last milk type chosen on this phone, read after hydration.
  const stored = useSyncExternalStore(noop, rememberedKind, () => "BOTTLE_BREASTMILK" as Kind);
  const [chosen, setKindState] = useState<Kind | null>(null);
  const kind = chosen ?? stored;
  const when = useWhen();
  const [pending, start] = useSubmitTransition();
  const unit = volumeUnit(units);

  const setKind = (k: Kind) => {
    setKindState(k);
    try {
      localStorage.setItem(KIND_KEY, k);
    } catch {}
  };
  const nudge = (d: number) =>
    setAmount((a) => Math.min(max, Math.max(step, Number(((a ?? presets[2]) + d * step).toFixed(1)))));

  function save() {
    if (!amount) return;
    // In the add sheet, close at once: the save finishes behind it and the
    // toast confirms it (or says what went wrong).
    onDone?.();
    start(async () => {
      const r = await logMilkFeed({
        timestamp: when.iso(),
        type: kind,
        amountMl: Math.round(displayToMl(amount, units) * 10) / 10,
      });
      if (!r.ok) return void toast.error(r.error);
      loggedToast(`Logged ${amount} ${unit} bottle · ${r.by}`, () => removeMilkFeed(r.id));
      setAmount(null);
      when.reset();
    });
  }

  return (
    <div className="grid gap-4">
      <Segmented label="Milk" value={kind} onChange={setKind} options={KINDS} />

      <div
        role="radiogroup"
        aria-label={`Amount in ${unit}`}
        onKeyDown={(e) => roving(e, presets.map((p) => ({ value: String(p) })), amount == null ? null : String(amount), (v) => setAmount(Number(v)))}
        className="grid grid-cols-5 gap-2"
      >
        {presets.map((p, i) => (
          <TactileButton
            key={p}
            role="radio"
            aria-checked={amount === p}
            tabIndex={amount === p || (!presets.includes(amount as number) && i === 0) ? 0 : -1}
            onClick={() => setAmount(p)}
            className={cn(
              "flex h-14 flex-col items-center justify-center rounded-xl border text-base font-medium tabular-nums transition-colors",
              amount === p ? "border-foreground bg-foreground text-background" : "glass-rim bg-surface hover:bg-muted",
            )}
          >
            {p}
            <span className={cn("text-[0.6875rem] font-normal", amount === p ? "text-background/70" : "text-muted-foreground")}>{unit}</span>
          </TactileButton>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Less, ${step} ${unit}`}
          onClick={() => nudge(-1)}
          className="grid size-11 place-items-center rounded-full border border-border hover:bg-muted"
        >
          <Minus className="size-4" strokeWidth={1.5} />
        </button>
        <label className="relative flex-1">
          <span className="sr-only">Custom amount in {unit}</span>
          <input
            id={`${idPrefix}-amount`}
            inputMode="decimal"
            placeholder="Other amount"
            value={amount ?? ""}
            onChange={(e) => {
              const v = Number(e.target.value.replace(",", "."));
              setAmount(e.target.value === "" || Number.isNaN(v) ? null : Math.min(v, max));
            }}
            className="h-11 w-full rounded-lg border border-input bg-surface px-3 pr-10 text-center tabular-nums"
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-label text-muted-foreground">{unit}</span>
        </label>
        <button
          type="button"
          aria-label={`More, ${step} ${unit}`}
          onClick={() => nudge(1)}
          className="grid size-11 place-items-center rounded-full border border-border hover:bg-muted"
        >
          <Plus className="size-4" strokeWidth={1.5} />
        </button>
      </div>

      <WhenPicker when={when} id={`${idPrefix}-when`} />

      <Button type="button" onClick={save} disabled={!amount || pending} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        {amount ? `Save ${amount} ${unit}` : "Choose an amount"}
      </Button>
    </div>
  );
}
