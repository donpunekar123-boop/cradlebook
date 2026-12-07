"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "@/lib/toast";

import { logPlaySession, removePlaySession } from "@/app/(app)/play/actions";
import { Chips } from "@/components/feeding/shared";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { Asset3D } from "@/components/visual/asset-3d";
import { Button } from "@/components/ui/button";
import type { PlayActivity } from "@/data/play-activities";
import { loggedToast } from "@/lib/undo-toast";
import { cn } from "@/lib/utils";

import { field } from "./shared";
import { ENJOYMENT_OPTIONS, type EnjoymentValue, type ParentLabel } from "./types";
import { useSubmitTransition } from "@/lib/use-submit-guard";
import { usePronouns } from "@/components/profile/pronouns-context";

/** "Played today": how the child took it, and an optional line for the Play Passport. */
export function LogPlaySheet({
  activity,
  me,
  onClose,
}: {
  activity: PlayActivity | null;
  me: ParentLabel;
  onClose: () => void;
}) {
  return (
    <AdaptiveSheet open={Boolean(activity)} onOpenChange={(o) => !o && onClose()}>
      {activity && <LogPlayForm key={activity.id} activity={activity} me={me} onDone={onClose} />}
    </AdaptiveSheet>
  );
}

function LogPlayForm({ activity, me, onDone }: { activity: PlayActivity; me: ParentLabel; onDone: () => void }) {
  const pro = usePronouns();
  const [enjoyment, setEnjoyment] = useState<EnjoymentValue | null>(null);
  const [note, setNote] = useState("");
  const [cue, setCue] = useState("");
  const [pending, start] = useSubmitTransition();

  function save() {
    if (!enjoyment) return void toast.error(`How did ${pro.they} take it?`);
    start(async () => {
      const r = await logPlaySession({ activityId: activity.id, enjoyment, whatLitHerUp: note, everydayCue: cue });
      if (!r.ok) return void toast.error(r.error);
      // The actions revalidate the page themselves; no extra refresh needed.
      loggedToast(`Played ${activity.title.toLowerCase()} · ${me}`, () => removePlaySession(r.id!));
      onDone();
    });
  }

  return (
    <div className="grid gap-5 px-5 pt-5 pb-6">
      <div className="flex items-center gap-3">
        <Asset3D name={activity.asset} size={44} />
        <div className="min-w-0">
          <AdaptiveSheetTitle className="font-serif text-title font-normal">{activity.title}</AdaptiveSheetTitle>
          <AdaptiveSheetDescription className="text-sm text-muted-foreground">{activity.why}</AdaptiveSheetDescription>
        </div>
      </div>

      <div>
        <span className="mb-2 block text-label font-medium">How {pro.they} took it</span>
        <Chips label={`How ${pro.they} took it`} value={enjoyment} onChange={setEnjoyment} options={ENJOYMENT_OPTIONS} />
      </div>

      <label className="block">
        <span className="mb-2 block text-label font-medium">
          What lit {pro.them} up <span className="font-normal text-muted-foreground">optional</span>
        </span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={280}
          placeholder="Giggled every time the cloth came off"
          className={cn(field, "py-2")}
        />
      </label>

      <label className="block">
        <span className="mb-2 block text-label font-medium">
          A cue to repeat <span className="font-normal text-muted-foreground">optional</span>
        </span>
        <input
          value={cue}
          onChange={(e) => setCue(e.target.value)}
          maxLength={140}
          placeholder="Peek-a-boo with the towel at bath time"
          className={cn(field, "h-11")}
        />
      </label>

      <Button type="button" onClick={save} disabled={pending} className="h-12 rounded-full text-[0.9375rem]">
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        Save
      </Button>
    </div>
  );
}
