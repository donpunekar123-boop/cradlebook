"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "@/lib/toast";

import { loggedToast } from "@/lib/undo-toast";

import { logMilkFeed, removeMilkFeed } from "@/app/(app)/feeding/actions";
import { Button } from "@/components/ui/button";

import { BottleLogger } from "./bottle-logger";
import { Chips, Segmented, useWhen, WhenPicker } from "./shared";
import { useSubmitTransition } from "@/lib/use-submit-guard";

const SIDES = [
  { value: "BREAST_LEFT", label: "Left" },
  { value: "BREAST_RIGHT", label: "Right" },
  { value: "BREAST_BOTH", label: "Both" },
] as const;

/** The quick-add sheet's feed form: a bottle, or a nursing session after the fact. */
export function QuickFeed({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"bottle" | "nursing">("bottle");
  return (
    <div className="grid gap-5 pt-2">
      <Segmented
        label="Feed"
        value={mode}
        onChange={setMode}
       
        options={[
          { value: "bottle", label: "Bottle" },
          { value: "nursing", label: "Nursing" },
        ]}
      />
      {mode === "bottle" ? <BottleLogger onDone={onDone} idPrefix="qa-bottle" /> : <NursingAfter onDone={onDone} />}
    </div>
  );
}

function NursingAfter({ onDone }: { onDone: () => void }) {
  const [side, setSide] = useState<(typeof SIDES)[number]["value"] | null>(null);
  const [minutes, setMinutes] = useState("");
  const when = useWhen();
  const [pending, start] = useSubmitTransition();

  function save() {
    if (!side) return;
    const m = Number(minutes);
    onDone(); // close at once; the toast confirms the save
    start(async () => {
      const r = await logMilkFeed({
        timestamp: when.iso(),
        type: side,
        durationMinutes: minutes && Number.isFinite(m) ? Math.round(m) : null,
      });
      if (!r.ok) return void toast.error(r.error);
      loggedToast(`Logged nursing · ${r.by}`, () => removeMilkFeed(r.id));
    });
  }

  return (
    <div className="grid gap-5">
      <Chips label="Side" value={side} onChange={setSide} options={SIDES} />
      <label className="relative">
        <span className="mb-2 block text-label font-medium">
          Minutes <span className="font-normal text-muted-foreground">optional</span>
        </span>
        <input
          inputMode="numeric"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))}
          placeholder="15"
          className="h-11 w-full rounded-lg border border-input bg-surface px-3 tabular-nums"
        />
      </label>
      <WhenPicker when={when} id="qa-nursing-when" />
      <Button type="button" onClick={save} disabled={!side || pending} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        {side ? "Save" : "Choose a side"}
      </Button>
    </div>
  );
}
