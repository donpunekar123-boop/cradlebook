"use client";

import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState, type ReactNode } from "react";
import { toast } from "@/lib/toast";

import { addAllergy, removeAllergy, saveEmergency, type FormState } from "@/app/(app)/emergency/actions";
import { Segmented } from "@/components/feeding/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { keepValues } from "@/lib/keep-values";
import { cn } from "@/lib/utils";
import { usePronouns } from "@/components/profile/pronouns-context";
import { cap } from "@/lib/pronouns";
import { useSubmitTransition } from "@/lib/use-submit-guard";

const inputCls = "h-11 rounded-lg border-input bg-surface shadow-none tabular-nums placeholder:text-muted-foreground";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-x-6 gap-y-5 border-t border-hairline py-8 sm:grid-cols-2">
      <legend className="float-left mb-1 w-full font-serif text-title sm:col-span-2">{title}</legend>
      {children}
    </fieldset>
  );
}

function Field({ label, name, errors, className, children }: { label: string; name: string; errors?: FormState["errors"]; className?: string; children: ReactNode }) {
  const err = errors?.[name]?.[0];
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={name} className="text-label font-medium">
        {label}
      </Label>
      {children}
      {err && <p className="text-label text-destructive">{err}</p>}
    </div>
  );
}

export type EmergencyDefaults = Partial<
  Record<
    | "motherPhone"
    | "fatherPhone"
    | "pediatricianName"
    | "pediatricianPhone"
    | "clinicName"
    | "clinicAddress"
    | "insuranceProvider"
    | "insuranceNumber"
    | "nationalId"
    | "emergencyNotes",
    string
  >
>;

export function EmergencyForm({ defaults }: { defaults: EmergencyDefaults }) {
  const pro = usePronouns();
  const router = useRouter();
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await saveEmergency(prev, fd);
    if (r.ok) {
      toast(r.message);
      router.push("/emergency");
    }
    return r;
  }, {});
  const e = state.errors;
  const input = (name: keyof EmergencyDefaults, props: React.ComponentProps<"input"> = {}) => (
    <Input id={name} name={name} defaultValue={defaults[name] ?? ""} className={inputCls} aria-invalid={!!e?.[name]} {...props} />
  );

  return (
    <form onSubmit={keepValues(action, pending)} noValidate>
      <Section title="Parents">
        <Field label="Mom's phone" name="motherPhone" errors={e}>{input("motherPhone", { type: "tel", autoComplete: "off" })}</Field>
        <Field label="Dad's phone" name="fatherPhone" errors={e}>{input("fatherPhone", { type: "tel", autoComplete: "off" })}</Field>
      </Section>
      <Section title={`${cap(pro.their)} doctor`}>
        <Field label="Pediatrician" name="pediatricianName" errors={e}>{input("pediatricianName")}</Field>
        <Field label="Phone" name="pediatricianPhone" errors={e}>{input("pediatricianPhone", { type: "tel" })}</Field>
        <Field label="Clinic or hospital" name="clinicName" errors={e}>{input("clinicName")}</Field>
        <Field label="Address" name="clinicAddress" errors={e}>{input("clinicAddress")}</Field>
      </Section>
      <Section title="Insurance and ID">
        <Field label="Insurer" name="insuranceProvider" errors={e}>{input("insuranceProvider")}</Field>
        <Field label="Policy number" name="insuranceNumber" errors={e}>{input("insuranceNumber")}</Field>
        <Field label="ID number" name="nationalId" errors={e}>{input("nationalId")}</Field>
      </Section>
      <Section title="Anything else">
        <Field label={`Notes for whoever is caring for ${pro.them}`} name="emergencyNotes" errors={e} className="sm:col-span-2">
          <Textarea
            id="emergencyNotes"
            name="emergencyNotes"
            rows={4}
            defaultValue={defaults.emergencyNotes ?? ""}
            placeholder="Settles best when held upright. Febrile seizure once, in March."
            className="rounded-lg border-input bg-surface shadow-none placeholder:text-muted-foreground"
          />
        </Field>
      </Section>
      <div className="sticky bottom-0 -mx-5 border-t border-hairline bg-background/95 px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1rem)] backdrop-blur-sm sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
        {state.message && !state.ok && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending} className="h-12 w-full rounded-full text-[0.9375rem] sm:w-auto sm:px-8">
          {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
          Save
        </Button>
      </div>
    </form>
  );
}

const SEVERITIES = [
  { value: "MILD", label: "Mild" },
  { value: "MODERATE", label: "Moderate" },
  { value: "SEVERE", label: "Severe" },
] as const;

export function AllergyEditor({ allergies }: { allergies: { id: string; allergen: string; reaction: string | null; severity: string }[] }) {
  const [formKey, setFormKey] = useState(0);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const r = await addAllergy(prev, fd);
    if (r.ok) {
      toast(r.message);
      setFormKey((k) => k + 1);
    }
    return r;
  }, {});
  const [busy, start] = useSubmitTransition();

  return (
    <section className="border-t border-hairline py-8">
      <h2 className="mb-4 font-serif text-title">Allergies</h2>
      {allergies.length > 0 && (
        <ul className="mb-6 divide-y divide-hairline rounded-lg border border-hairline">
          {allergies.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5 pr-1.5 pl-4">
              <span className="min-w-0 flex-1">
                <span className={cn(a.severity === "SEVERE" && "text-destructive")}>{a.allergen}</span>
                <span className="text-sm text-muted-foreground">
                  {" · "}
                  {SEVERITIES.find((s) => s.value === a.severity)?.label}
                  {a.reaction && `, ${a.reaction}`}
                </span>
              </span>
              <button
                type="button"
                disabled={busy}
                aria-label={`Remove ${a.allergen}`}
                onClick={() => start(async () => { await removeAllergy(a.id); toast(`${a.allergen} removed`); })}
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form key={formKey} onSubmit={keepValues(action, pending)} noValidate className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
        <Field label="Allergic to" name="allergen" errors={state.errors}>
          <Input id="allergen" name="allergen" placeholder="Peanuts" className={inputCls} />
        </Field>
        <Field label="Reaction" name="reaction" errors={state.errors}>
          <Input id="reaction" name="reaction" placeholder="Hives around the mouth" className={inputCls} />
        </Field>
        <div className="grid gap-2">
          <span className="text-label font-medium">Severity</span>
          <SeverityPicker />
        </div>
        <Button type="submit" variant="outline" disabled={pending} className="h-10 w-fit rounded-full px-5 sm:col-span-3">
          {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
          Add allergy
        </Button>
      </form>
    </section>
  );
}

/** Severity for a new allergy: the shared pills, posted with the form. Re-mounts with the form, so it resets to Mild. */
function SeverityPicker() {
  const [severity, setSeverity] = useState<(typeof SEVERITIES)[number]["value"]>("MILD");
  return (
    <>
      <input type="hidden" name="severity" value={severity} />
      <Segmented label="Severity" value={severity} onChange={setSeverity} options={SEVERITIES} />
    </>
  );
}
