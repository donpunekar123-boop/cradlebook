"use client";

import { Loader2 } from "lucide-react";
import { useActionState, type ReactNode } from "react";

import { saveChild, type SaveChildState } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { keepValues } from "@/lib/keep-values";
import { cap, PRONOUN_KEYS, PRONOUN_LABEL, pronounsFor, type PronounKey } from "@/lib/pronouns";
import { cn } from "@/lib/utils";
import { BLOOD_GROUPS, bloodGroupLabel } from "@/lib/validation/child";

export type ChildFormDefaults = {
  name: string;
  sex?: "FEMALE" | "MALE";
  pronouns?: PronounKey;
  nickname?: string | null;
  dateOfBirth?: string; // yyyy-mm-dd
  timeOfBirth?: string | null;
  birthWeightKg?: string | null;
  birthLengthCm?: string | null;
  birthHeadCm?: string | null;
  bloodGroup?: string;
  vaccineSchedule?: string;
  pediatricianName?: string | null;
  pediatricianPhone?: string | null;
};

const SCHEDULES = [
  { value: "WHO", label: "WHO", hint: "International" },
  { value: "IAP", label: "IAP", hint: "India" },
  { value: "CDC", label: "CDC", hint: "United States" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-x-6 gap-y-5 border-t border-hairline py-8 sm:grid-cols-2">
      <legend className="float-left mb-1 w-full font-serif text-title sm:col-span-2">{title}</legend>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  name,
  optional,
  errors,
  className,
  children,
}: {
  label: string;
  name: string;
  optional?: boolean;
  errors?: Record<string, string[]>;
  className?: string;
  children: ReactNode;
}) {
  const err = errors?.[name]?.[0];
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={name} className="text-label font-medium">
        {label}
        {optional && <span className="font-normal text-muted-foreground">optional</span>}
      </Label>
      {children}
      {err && (
        <p id={`${name}-error`} className="text-label text-destructive">
          {err}
        </p>
      )}
    </div>
  );
}

function Choice({ name, legend, hint, options, value, errors }: { name: string; legend: string; hint?: string; options: { value: string; label: string }[]; value?: string; errors?: Record<string, string[]> }) {
  const err = errors?.[name]?.[0];
  return (
    <div className="grid content-start gap-2">
      <span id={`${name}-legend`} className="text-label font-medium">
        {legend}
        {hint && <span className="font-normal text-muted-foreground"> {hint}</span>}
      </span>
      <div role="radiogroup" aria-labelledby={`${name}-legend`} aria-describedby={err ? `${name}-error` : undefined} className="flex rounded-lg border border-input bg-surface p-1">
        {options.map((o) => (
          <label key={o.value} className="flex h-9 flex-1 cursor-pointer items-center justify-center rounded-md px-2 text-sm whitespace-nowrap transition-colors has-checked:bg-lavender-soft has-checked:font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring">
            <input type="radio" name={name} value={o.value} defaultChecked={value === o.value} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
      {err && (
        <p id={`${name}-error`} className="text-label text-destructive">
          {err}
        </p>
      )}
    </div>
  );
}

const inputCls =
  "h-11 rounded-lg border-input bg-surface shadow-none tabular-nums placeholder:text-muted-foreground";

export function ChildForm({ defaults, submitLabel }: { defaults: ChildFormDefaults; submitLabel: string }) {
  const [state, action, pending] = useActionState<SaveChildState, FormData>(saveChild, {});
  const e = state.errors;
  const aria = (n: string) => (e?.[n] ? { "aria-invalid": true, "aria-describedby": `${n}-error` } : {});
  // A new profile has no pronouns yet, so its headings stay neutral.
  const pro = defaults.pronouns ? pronounsFor(defaults.pronouns) : null;

  return (
    <form onSubmit={keepValues(action, pending)} noValidate>
      <Section title={pro ? cap(pro.them) : "Your child"}>
        <Field label="Name" name="name" errors={e}>
          <Input id="name" name="name" defaultValue={defaults.name} required className={inputCls} {...aria("name")} />
        </Field>
        <Field label="Nickname" name="nickname" optional errors={e}>
          <Input id="nickname" name="nickname" defaultValue={defaults.nickname ?? ""} className={inputCls} />
        </Field>
        <Field label="Date of birth" name="dateOfBirth" errors={e}>
          <Input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            required
            max={new Date().toISOString().slice(0, 10)}
            defaultValue={defaults.dateOfBirth}
            className={inputCls}
            {...aria("dateOfBirth")}
          />
        </Field>
        <Field label="Time of birth" name="timeOfBirth" optional errors={e}>
          <Input id="timeOfBirth" name="timeOfBirth" type="time" defaultValue={defaults.timeOfBirth ?? ""} className={inputCls} />
        </Field>
        <Choice
          name="sex"
          legend="Sex"
          hint="for the WHO growth charts"
          value={defaults.sex}
          errors={e}
          options={[
            { value: "FEMALE", label: "Girl" },
            { value: "MALE", label: "Boy" },
          ]}
        />
        <Choice name="pronouns" legend="Pronouns" hint="used in the app" value={defaults.pronouns} errors={e} options={PRONOUN_KEYS.map((k) => ({ value: k, label: PRONOUN_LABEL[k] }))} />
        <Field label="Blood group" name="bloodGroup" errors={e}>
          <Select name="bloodGroup" defaultValue={defaults.bloodGroup ?? "UNKNOWN"}>
            <SelectTrigger id="bloodGroup" className="h-11! w-full rounded-lg border-input bg-surface shadow-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BLOOD_GROUPS.map((g) => (
                <SelectItem key={g} value={g}>
                  {bloodGroupLabel(g)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Section>

      <Section title="At birth">
        <Field label="Weight, kg" name="birthWeightKg" errors={e}>
          <Input id="birthWeightKg" name="birthWeightKg" inputMode="decimal" placeholder="3.25" defaultValue={defaults.birthWeightKg ?? ""} className={inputCls} {...aria("birthWeightKg")} />
        </Field>
        <Field label="Length, cm" name="birthLengthCm" errors={e}>
          <Input id="birthLengthCm" name="birthLengthCm" inputMode="decimal" placeholder="49.5" defaultValue={defaults.birthLengthCm ?? ""} className={inputCls} {...aria("birthLengthCm")} />
        </Field>
        <Field label="Head circumference, cm" name="birthHeadCm" optional errors={e}>
          <Input id="birthHeadCm" name="birthHeadCm" inputMode="decimal" placeholder="34" defaultValue={defaults.birthHeadCm ?? ""} className={inputCls} {...aria("birthHeadCm")} />
        </Field>
      </Section>

      <Section title="Vaccination schedule">
        <div role="radiogroup" aria-label="Vaccination schedule" className="grid divide-y divide-hairline overflow-hidden rounded-lg border border-input bg-surface sm:col-span-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {SCHEDULES.map((o) => (
            <label key={o.value} className="flex cursor-pointer items-center gap-3 px-4 py-3.5 transition-colors has-checked:bg-lavender-soft/70">
              <input
                type="radio"
                name="vaccineSchedule"
                value={o.value}
                defaultChecked={(defaults.vaccineSchedule ?? "WHO") === o.value}
                className="size-4 accent-primary"
              />
              <span className="text-sm font-medium">{o.label}</span>
              <span className="text-label text-muted-foreground">{o.hint}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title={pro ? `${cap(pro.their)} doctor` : "Doctor"}>
        <Field label="Pediatrician" name="pediatricianName" optional errors={e}>
          <Input id="pediatricianName" name="pediatricianName" defaultValue={defaults.pediatricianName ?? ""} className={inputCls} />
        </Field>
        <Field label="Phone" name="pediatricianPhone" optional errors={e}>
          <Input id="pediatricianPhone" name="pediatricianPhone" type="tel" defaultValue={defaults.pediatricianPhone ?? ""} className={inputCls} />
        </Field>
      </Section>

      <div className="sticky bottom-0 -mx-5 border-t border-hairline bg-background/95 px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1rem)] backdrop-blur-sm sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
        {state.message && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {state.message}
          </p>
        )}
        <Button type="submit" disabled={pending} className="h-12 w-full rounded-full text-[0.9375rem] sm:w-auto sm:px-8">
          {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
