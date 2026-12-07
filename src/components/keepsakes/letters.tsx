"use client";

import { Loader2, PenLine, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { toast } from "@/lib/toast";

import { peekLetter, removeLetter, writeLetter } from "@/app/(app)/keepsakes/actions";
import { Segmented } from "@/components/feeding/shared";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Asset3D } from "@/components/visual/asset-3d";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { usePronouns } from "@/components/profile/pronouns-context";
import { useSubmitTransition } from "@/lib/use-submit-guard";

export type LetterView = {
  id: string;
  title: string;
  body: string | null; // null while sealed
  written: string; // "4 Dec 2026"
  author: "Mom" | "Dad";
  mine: boolean;
  sealed: boolean;
  locked: boolean;
  unlock: string | null; // YYYY-MM-DD
  unlockLabel: string | null; // "16 Jul 2031"
  opensIn: string | null; // "in 4 years"
};

/** The nth birthday, as YYYY-MM-DD. */
const birthday = (dob: string, n: number) => `${Number(dob.slice(0, 4)) + n}${dob.slice(4)}`;

export function Letters({ letters, dob, today, name }: { letters: LetterView[]; dob: string; today: string; name: string }) {
  const pro = usePronouns();
  const [composing, setComposing] = useState(false);
  return (
    <div className="grid gap-10">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Asset3D name="love-letter" size={44} />
          <p className="font-serif text-title tabular-nums">
            {letters.length} <span className="text-muted-foreground">{letters.length === 1 ? "letter" : "letters"}</span>
          </p>
        </div>
        <Button type="button" onClick={() => setComposing(true)} className="h-11 rounded-full">
          <PenLine className="size-4" strokeWidth={1.5} />
          Write
        </Button>
      </div>

      {letters.length ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {letters.map((l) => (l.locked ? <SealedCard key={l.id} l={l} /> : <OpenCard key={l.id} l={l} />))}
        </ul>
      ) : (
        <p className="border-t border-hairline pt-6 text-sm text-muted-foreground">Letters for {pro.them} to read one day.</p>
      )}

      <Composer open={composing} onClose={() => setComposing(false)} dob={dob} today={today} name={name} />
    </div>
  );
}

// ───────────── cards ─────────────

function SealedCard({ l }: { l: LetterView }) {
  const reduce = useReducedMotion();
  const [body, setBody] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useSubmitTransition();

  const peek = () => {
    if (!confirm) return setConfirm(true);
    start(async () => {
      const r = await peekLetter(l.id);
      if (!r.ok) return void toast.error(r.error);
      setBody(r.body);
      setConfirm(false);
    });
  };

  return (
    <motion.li
      whileHover={reduce ? undefined : { rotateY: -6, rotateX: 3, y: -2 }}
      transition={spring.gentle}
      style={{ transformPerspective: 900 }}
      className="flex flex-col rounded-2xl bg-surface-sunken p-5"
    >
      <div className="flex items-start gap-4">
        <Asset3D name="envelope" size={64} className="-mt-1 drop-shadow-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-lg">{l.title}</p>
          <p className="text-label text-muted-foreground">From {l.author}</p>
          <p className="mt-2 text-sm tabular-nums">
            Opens {l.opensIn}
            <span className="text-muted-foreground"> · {l.unlockLabel}</span>
          </p>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {body && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring.gentle} className="overflow-hidden">
            <p className="mt-4 border-t border-hairline pt-4 text-[0.9375rem] leading-7 whitespace-pre-wrap">{body}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-4 flex items-center justify-between gap-3 text-label text-muted-foreground">
        <span>Written {l.written}</span>
        {body ? (
          <button type="button" onClick={() => setBody(null)} className="underline-offset-4 hover:text-foreground hover:underline">
            Seal again
          </button>
        ) : (
          <button
            type="button"
            onClick={peek}
            onBlur={() => setConfirm(false)}
            disabled={pending}
            className={cn("underline-offset-4 hover:text-foreground hover:underline", confirm && "text-foreground")}
          >
            {pending ? "Opening" : confirm ? "Tap again to peek" : "Peek anyway"}
          </button>
        )}
      </div>
    </motion.li>
  );
}

function OpenCard({ l }: { l: LetterView }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useSubmitTransition();
  const long = (l.body?.length ?? 0) > 280;
  return (
    <li className="flex flex-col rounded-2xl border border-hairline bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-serif text-lg">{l.title}</p>
        <span className="shrink-0 text-label text-muted-foreground">From {l.author}</span>
      </div>
      <p className={cn("mt-3 text-[0.9375rem] leading-7 whitespace-pre-wrap", !open && long && "line-clamp-5")}>{l.body}</p>
      {long && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 w-fit text-sm text-link underline-offset-4 hover:underline">
          {open ? "Less" : "Read all"}
        </button>
      )}
      <div className="mt-4 flex items-center justify-between gap-3 text-label text-muted-foreground">
        <span>
          Written {l.written}
          {l.sealed && l.unlockLabel && <>, opened {l.unlockLabel}</>}
        </span>
        {l.mine && (
          <button
            type="button"
            disabled={pending}
            onBlur={() => setConfirm(false)}
            onClick={() => {
              if (!confirm) return setConfirm(true);
              start(async () => {
                const r = await removeLetter(l.id);
                if (!r.ok) toast.error(r.error);
              });
            }}
            aria-label={confirm ? "Tap again to delete" : "Delete letter"}
            className={cn("-mr-2 grid size-9 place-items-center rounded-full hover:bg-muted", confirm && "text-destructive")}
          >
            <Trash2 className="size-4" strokeWidth={1.5} />
          </button>
        )}
      </div>
    </li>
  );
}

// ───────────── composer ─────────────

type Preset = "1" | "5" | "18" | "custom";

function Composer({ open, onClose, dob, today, name }: { open: boolean; onClose: () => void; dob: string; today: string; name: string }) {
  const pro = usePronouns();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [seal, setSeal] = useState(false);
  const [preset, setPreset] = useState<Preset>("18");
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useSubmitTransition();

  // Only birthdays still ahead are offered.
  const presets = (["1", "5", "18"] as const).filter((n) => birthday(dob, Number(n)) > today);
  const effective: Preset = preset === "custom" || presets.includes(preset) ? preset : (presets.at(-1) ?? "custom");
  const unlock = effective === "custom" ? custom : birthday(dob, Number(effective));
  const ordinal = { "1": "1st", "5": "5th", "18": "18th" } as const;

  function save() {
    setError(null);
    start(async () => {
      const r = await writeLetter({ title, body, seal, unlockDate: seal ? unlock || null : null });
      if (!r.ok) return setError(r.error);
      toast(seal ? "Sealed" : "Letter saved");
      setTitle("");
      setBody("");
      setSeal(false);
      onClose();
    });
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto h-[94dvh] w-full max-w-2xl gap-0 overflow-y-auto rounded-t-2xl border-border bg-background p-0 pb-[env(safe-area-inset-bottom)]">
        <div className="grid gap-5 px-5 pt-6 pb-6 sm:px-8">
          <SheetTitle className="sr-only">Write a letter</SheetTitle>
          <SheetDescription className="sr-only">{`A letter for ${pro.them} to read one day`}</SheetDescription>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`Dear ${name}`}
            aria-label="Title"
            maxLength={120}
            className="w-full bg-transparent font-serif text-headline outline-none placeholder:text-muted-foreground"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Tonight you..."
            aria-label="Letter"
            maxLength={20000}
            className="min-h-[40dvh] w-full resize-none bg-transparent text-[1.0625rem] leading-8 outline-none placeholder:text-muted-foreground"
          />

          <div className="grid gap-4 border-t border-hairline pt-5">
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm">Seal until a future date</span>
              <Switch checked={seal} onCheckedChange={setSeal} />
            </label>
            <AnimatePresence initial={false}>
              {seal && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring.gentle} className="grid gap-3 overflow-hidden">
                  <Segmented
                    label="Opens on"
                    value={effective}
                    onChange={setPreset}
                    options={[
                      ...presets.map((n) => ({ value: n, label: `${ordinal[n]} birthday` })),
                      { value: "custom" as const, label: "Date" },
                    ]}
                  />
                  {effective === "custom" ? (
                    <input
                      type="date"
                      aria-label="Opens on"
                      value={custom}
                      min={today}
                      onChange={(e) => setCustom(e.target.value)}
                      className="h-11 rounded-lg border border-input bg-surface px-3 text-sm tabular-nums"
                    />
                  ) : (
                    <p className="text-label text-muted-foreground tabular-nums">
                      {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${unlock}T00:00:00Z`))}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {error && (
            <p role="alert" className="text-label text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <Button type="button" onClick={save} disabled={pending} className="h-12 flex-1 rounded-full">
              {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
              {seal ? "Seal letter" : "Save letter"}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose} className="h-12 rounded-full">
              Close
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
