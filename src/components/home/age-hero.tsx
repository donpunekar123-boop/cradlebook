"use client";

import { useSyncExternalStore } from "react";

import { exactAge } from "@/lib/age";

const subscribe = () => () => {};
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/**
 * Her exact age in the viewer's own timezone. Computed after hydration so the
 * server never guesses the date; the line height is reserved to avoid a jump.
 */
export function AgeHero({ dob, name, born }: { dob: string; name: string; born: string }) {
  const today = useSyncExternalStore(subscribe, () => new Date().toDateString(), () => null);
  const [y, m, d] = dob.split("-").map(Number);
  const age = today ? exactAge(new Date(y, m - 1, d), new Date(today)) : null;
  const birthday = age && age.years > 0 && age.months === 0 && age.days === 0;

  const lead = age
    ? [age.years && plural(age.years, "year"), (age.years || age.months) && plural(age.months, "month")]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <div className="min-h-[9.5rem] sm:min-h-[11rem]" aria-live="polite">
      {age && (
        <>
          {birthday && <p className="mb-3 text-link">Happy {ordinal(age.years)} birthday, {name}</p>}
          <h1 className="text-display tabular-nums sm:text-[4.25rem]">
            <span className="sr-only">{name} is </span>
            {lead}
            <span className="block italic text-link">
              {lead ? "and " : ""}
              {plural(age.days, "day")}
            </span>
          </h1>
          <p className="mt-5 text-sm text-muted-foreground tabular-nums">
            {born}
            <span className="mx-2 text-border">/</span>
            {age.totalDays.toLocaleString()} days
          </p>
        </>
      )}
    </div>
  );
}
