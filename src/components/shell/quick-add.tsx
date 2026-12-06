"use client";

import { ChevronLeft, HeartPulse, Loader2, Milk, Plus, Ruler, Sparkles, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useActionState,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  addHealthNote,
  addMeasurement,
  addMilestone,
  type EntryState,
} from "@/app/(app)/entries-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { QuickFeed } from "@/components/feeding/quick-feed";
import { FilePicker } from "@/components/media/file-picker";
import { useUnits } from "@/components/units/units-store";
import { keepValues } from "@/lib/keep-values";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type EntryKind = "feed" | "measurement" | "health" | "milestone";

const KINDS: { kind: EntryKind; label: string; hint: string; icon: LucideIcon }[] = [
  { kind: "feed", label: "Feed", hint: "Bottle or nursing", icon: Milk },
  { kind: "measurement", label: "Measurement", hint: "Weight, length, head", icon: Ruler },
  { kind: "health", label: "Health note", hint: "Temperature, symptom, visit", icon: HeartPulse },
  { kind: "milestone", label: "Milestone", hint: "A first, a moment", icon: Sparkles },
];

type Ctx = { open: (kind?: EntryKind) => void };
const QuickAddContext = createContext<Ctx>({ open: () => {} });
export const useQuickAdd = () => useContext(QuickAddContext);

const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useIsWide = () =>
  useSyncExternalStore(subscribeWide, () => window.matchMedia("(min-width: 1024px)").matches, () => false);

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [kind, setKind] = useState<EntryKind | null>(null);
  const wide = useIsWide();

  const open = useCallback((k?: EntryKind) => {
    setKind(k ?? null);
    setOpen(true);
  }, []);
  const value = useMemo(() => ({ open }), [open]);
  const close = () => setOpen(false);

  return (
    <QuickAddContext.Provider value={value}>
      {children}

      {/* Phone FAB, sits above the bottom navigation. */}
      <motion.button
        type="button"
        aria-label="Add"
        onClick={() => open()}
        whileTap={{ scale: 0.96 }}
        transition={spring.snappy}
        className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-40 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift lg:hidden print:hidden"
      >
        <Plus className="size-6" strokeWidth={1.5} />
      </motion.button>

      <Sheet open={isOpen} onOpenChange={setOpen}>
        <SheetContent
          side={wide ? "right" : "bottom"}
          className={cn(
            "gap-0 border-border bg-background p-0",
            wide ? "w-full sm:max-w-md" : "max-h-[92dvh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]",
          )}
        >
          <div className="flex items-center gap-2 px-5 pt-5 pb-2">
            {kind && (
              <button
                type="button"
                onClick={() => setKind(null)}
                aria-label="Back"
                className="-ml-2 flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <ChevronLeft className="size-5" strokeWidth={1.5} />
              </button>
            )}
            <SheetTitle className="font-serif text-title font-normal">
              {kind ? KINDS.find((k) => k.kind === kind)!.label : "Add"}
            </SheetTitle>
            <SheetDescription className="sr-only">Add a journal entry</SheetDescription>
          </div>

          <div className="overflow-y-auto px-5 pb-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={kind ?? "menu"}
                initial={{ opacity: 0, x: kind ? 12 : -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: kind ? -12 : 12 }}
                transition={spring.snappy}
              >
                {!kind && (
                  <ul className="divide-y divide-hairline">
                    {KINDS.map(({ kind: k, label, hint, icon: Icon }) => (
                      <li key={k}>
                        <button
                          type="button"
                          onClick={() => setKind(k)}
                          className="flex w-full items-center gap-4 py-4 text-left"
                        >
                          <Icon className="size-5 text-muted-foreground" strokeWidth={1.5} />
                          <span>
                            <span className="block">{label}</span>
                            <span className="text-label text-muted-foreground">{hint}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {kind === "feed" && <QuickFeed onDone={close} />}
                {kind === "measurement" && <MeasurementForm onDone={close} />}
                {kind === "health" && <HealthForm onDone={close} />}
                {kind === "milestone" && <MilestoneForm onDone={close} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </SheetContent>
      </Sheet>
    </QuickAddContext.Provider>
  );
}

/* ───────────── forms ───────────── */

const inputCls = "h-11 rounded-lg border-input bg-surface shadow-none tabular-nums";

function Field({
  label,
  name,
  state,
  optional,
  className,
  children,
}: {
  label: string;
  name: string;
  state: EntryState;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const err = state.errors?.[name]?.[0];
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={`qa-${name}`} className="text-label font-medium">
        {label}
        {optional && <span className="font-normal text-muted-foreground">optional</span>}
      </Label>
      {children}
      {err && <p className="text-label text-destructive">{err}</p>}
    </div>
  );
}

function useEntry(action: (s: EntryState, f: FormData) => Promise<EntryState>, onDone: () => void) {
  const [state, formAction, pending] = useActionState(action, {});
  useEffect(() => {
    if (state.ok) {
      toast(state.message);
      onDone();
    }
  }, [state, onDone]);
  return { state, formAction, pending };
}

function Submit({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <Button type="submit" disabled={pending} className="mt-2 h-12 w-full rounded-full text-[0.9375rem]">
      {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
      {children}
    </Button>
  );
}

function MeasurementForm({ onDone }: { onDone: () => void }) {
  const { state, formAction, pending } = useEntry(addMeasurement, onDone);
  const units = useUnits();
  return (
    <form onSubmit={keepValues(formAction)} noValidate className="grid gap-5 pt-2">
      <Field label="Date" name="measuredAt" state={state}>
        <Input id="qa-measuredAt" name="measuredAt" type="date" max={today()} defaultValue={today()} className={inputCls} />
      </Field>
      <input type="hidden" name="units" value={units} />
      {units === "METRIC" ? (
        <div className="grid grid-cols-3 gap-3">
          <Field label="Weight, kg" name="weightKg" state={state}>
            <Input id="qa-weightKg" name="weightKg" inputMode="decimal" placeholder="8.4" className={inputCls} autoFocus />
          </Field>
          <Field label="Length, cm" name="heightCm" state={state}>
            <Input id="qa-heightCm" name="heightCm" inputMode="decimal" placeholder="71" className={inputCls} />
          </Field>
          <Field label="Head, cm" name="headCm" state={state}>
            <Input id="qa-headCm" name="headCm" inputMode="decimal" placeholder="44" className={inputCls} />
          </Field>
        </div>
      ) : (
        <>
          <Field label="Weight" name="weightKg" state={state}>
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <Input id="qa-weightKg" name="weightLb" inputMode="numeric" placeholder="18" aria-label="Pounds" className={cn(inputCls, "pr-9")} autoFocus />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-label text-muted-foreground">lb</span>
              </div>
              <div className="relative">
                <Input id="qa-weightOz" name="weightOz" inputMode="decimal" placeholder="8" aria-label="Ounces" className={cn(inputCls, "pr-9")} />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-label text-muted-foreground">oz</span>
              </div>
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Length, in" name="heightCm" state={state}>
              <Input id="qa-heightCm" name="heightIn" inputMode="decimal" placeholder="28" className={inputCls} />
            </Field>
            <Field label="Head, in" name="headCm" state={state}>
              <Input id="qa-headCm" name="headIn" inputMode="decimal" placeholder="17.3" className={inputCls} />
            </Field>
          </div>
        </>
      )}
      <Field label="Note" name="notes" state={state} optional>
        <Textarea id="qa-notes" name="notes" rows={2} className="rounded-lg border-input bg-surface shadow-none" />
      </Field>
      <Submit pending={pending}>Save measurement</Submit>
    </form>
  );
}

const HEALTH_TYPES = [
  { value: "NOTE", label: "Note" },
  { value: "TEMPERATURE", label: "Temp" },
  { value: "SYMPTOM", label: "Symptom" },
  { value: "DOCTOR_VISIT", label: "Visit" },
  { value: "MEDICATION", label: "Medicine" },
] as const;

function HealthForm({ onDone }: { onDone: () => void }) {
  const { state, formAction, pending } = useEntry(addHealthNote, onDone);
  const [type, setType] = useState<(typeof HEALTH_TYPES)[number]["value"]>("NOTE");
  const isTemp = type === "TEMPERATURE";
  return (
    <form onSubmit={keepValues(formAction)} noValidate className="grid gap-5 pt-2">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="tzOffset" value={new Date().getTimezoneOffset()} />
      <div role="radiogroup" aria-label="Kind" className="flex rounded-full bg-muted p-1">
        {HEALTH_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={type === t.value}
            onClick={() => setType(t.value)}
            className="relative flex-1 rounded-full py-1.5 text-label font-medium text-muted-foreground transition-colors aria-checked:text-foreground"
          >
            {type === t.value && (
              <motion.span layoutId="health-kind" transition={spring.snappy} className="absolute inset-0 rounded-full bg-surface shadow-xs" />
            )}
            <span className="relative">{t.label}</span>
          </button>
        ))}
      </div>
      <Field label="When" name="occurredAt" state={state}>
        <Input id="qa-occurredAt" name="occurredAt" type="datetime-local" defaultValue={nowLocal()} className={inputCls} />
      </Field>
      {isTemp && (
        <Field label="Temperature, °C" name="temperatureC" state={state}>
          <Input id="qa-temperatureC" name="temperatureC" inputMode="decimal" placeholder="37.8" className={inputCls} autoFocus />
        </Field>
      )}
      {type === "MEDICATION" && (
        <>
          <Field label="Medicine" name="medicationName" state={state}>
            <Input id="qa-medicationName" name="medicationName" placeholder="Paracetamol syrup" className={inputCls} autoFocus />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dose" name="dosage" state={state} optional>
              <Input id="qa-dosage" name="dosage" placeholder="2.5 ml" className={inputCls} />
            </Field>
            <Field label="How often" name="frequency" state={state} optional>
              <Input id="qa-frequency" name="frequency" placeholder="Every 6 hours" className={inputCls} />
            </Field>
          </div>
        </>
      )}
      {!isTemp && type !== "MEDICATION" && (
        <Field label="Title" name="title" state={state}>
          <Input
            id="qa-title"
            name="title"
            placeholder={type === "DOCTOR_VISIT" ? "Twelve-month check-up" : type === "SYMPTOM" ? "Teething, a little fussy" : "Slept through the night"}
            className={inputCls}
            autoFocus
          />
        </Field>
      )}
      {type === "DOCTOR_VISIT" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Doctor" name="doctorName" state={state} optional>
              <Input id="qa-doctorName" name="doctorName" className={inputCls} />
            </Field>
            <Field label="Clinic" name="clinicName" state={state} optional>
              <Input id="qa-clinicName" name="clinicName" className={inputCls} />
            </Field>
          </div>
          <Field label="Diagnosis" name="diagnosis" state={state} optional>
            <Input id="qa-diagnosis" name="diagnosis" className={inputCls} />
          </Field>
        </>
      )}
      <Field label="Details" name="description" state={state} optional>
        <Textarea id="qa-description" name="description" rows={3} className="rounded-lg border-input bg-surface shadow-none" />
      </Field>
      {!isTemp && <FilePicker error={state.errors?.files?.[0]} label={type === "MEDICATION" || type === "DOCTOR_VISIT" ? "Attach the prescription or report" : undefined} />}
      <Submit pending={pending}>Save</Submit>
    </form>
  );
}

function MilestoneForm({ onDone }: { onDone: () => void }) {
  const { state, formAction, pending } = useEntry(addMilestone, onDone);
  return (
    <form onSubmit={keepValues(formAction)} noValidate className="grid gap-5 pt-2">
      <Field label="What happened" name="title" state={state}>
        <Input id="qa-title" name="title" placeholder="First steps" className={inputCls} autoFocus />
      </Field>
      <Field label="Date" name="achievedAt" state={state}>
        <Input id="qa-achievedAt" name="achievedAt" type="date" max={today()} defaultValue={today()} className={inputCls} />
      </Field>
      <Field label="The story" name="description" state={state} optional>
        <Textarea id="qa-description" name="description" rows={3} className="rounded-lg border-input bg-surface shadow-none" />
      </Field>
      <Submit pending={pending}>Save milestone</Submit>
    </form>
  );
}
