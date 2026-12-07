"use client";

import { Check, ChevronDown, Loader2, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { toast } from "@/lib/toast";

import { logSolidMeal, markReadiness, removeSolidMeal } from "@/app/(app)/feeding/actions";
import { AdaptiveSheet, AdaptiveSheetDescription, AdaptiveSheetTitle } from "@/components/glass/adaptive-sheet";
import { Rolling } from "@/components/motion/rolling";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ALLERGEN_NOTE,
  ALLERGENS,
  COMMON_FIRST_FOODS,
  FIRST_FOODS_GOAL,
  READINESS_NOTE,
  READINESS_SIGNS,
  type Allergen,
  type ReadinessSignKey,
} from "@/data/feeding-guide";
import { spring } from "@/lib/motion";
import { loggedToast } from "@/lib/undo-toast";
import { cn } from "@/lib/utils";
import { FOOD_CATEGORIES } from "@/lib/validation/feeding";

import { FirstFoodsBoard } from "./first-foods-board";
import { Chips, SectionTitle, SourceBadge, timeOf, useNow, useWhen, WhenPicker } from "./shared";
import {
  CATEGORY_LABEL,
  EATEN_LABEL,
  ENJOY_LABEL,
  MEAL_LABEL,
  PREP_LABEL,
  REACTION_LABEL,
  type MealView,
} from "./types";
import { usePronouns } from "@/components/profile/pronouns-context";
import { cap } from "@/lib/pronouns";
import { useSubmitTransition } from "@/lib/use-submit-guard";

export function SolidsPanel({
  meals,
  readiness,
  ageMonths,
}: {
  meals: MealView[];
  readiness: ReadinessSignKey[];
  ageMonths: number;
}) {
  return (
    <div className="grid gap-12">
      <Readiness checked={readiness} ageMonths={ageMonths} />
      <MealLogger meals={meals} />
      <FirstFoods meals={meals} />
      <Allergens meals={meals} />
      <RecentMeals meals={meals} />
    </div>
  );
}

// ───────────── Readiness ─────────────

function Readiness({ checked, ageMonths }: { checked: ReadinessSignKey[]; ageMonths: number }) {
  const [optimistic, setOptimistic] = useOptimistic(new Set(checked), (s, a: { sign: ReadinessSignKey; on: boolean }) => {
    const n = new Set(s);
    if (a.on) n.add(a.sign);
    else n.delete(a.sign);
    return n;
  });
  const [, start] = useTransition();
  const all = optimistic.size === READINESS_SIGNS.length;
  const [open, setOpen] = useState(!all);
  const inWindow = ageMonths >= 4 && ageMonths < 7;

  const toggle = (sign: ReadinessSignKey, on: boolean) =>
    start(async () => {
      setOptimistic({ sign, on });
      const r = await markReadiness(sign, on);
      if (!r.ok) toast.error("Couldn't save that");
    });

  return (
    <section
      aria-labelledby="readiness"
      className={cn("rounded-2xl p-5", inWindow && !all ? "bg-lavender-soft" : "border border-hairline")}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-baseline justify-between gap-4 text-left"
      >
        <h2 id="readiness" className="font-serif text-title">
          Ready for solids
        </h2>
        <span className="flex items-center gap-1.5 text-label text-muted-foreground tabular-nums">
          {optimistic.size} of {READINESS_SIGNS.length}
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} strokeWidth={1.5} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring.gentle}
            className="overflow-hidden"
          >
            <ul className="mt-4 grid gap-1">
              {READINESS_SIGNS.map((s) => {
                const on = optimistic.has(s.key);
                return (
                  <li key={s.key}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggle(s.key, !on)}
                      className="flex min-h-11 w-full items-center gap-3 text-left text-sm"
                    >
                      <span
                        className={cn(
                          "grid size-6 shrink-0 place-items-center rounded-full border transition-colors",
                          on ? "border-primary bg-primary text-primary-foreground" : "border-border",
                        )}
                      >
                        {on && <Check className="size-3.5" strokeWidth={2} />}
                      </span>
                      {s.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">{READINESS_NOTE.text}</p>
            <SourceBadge {...READINESS_NOTE} className="mt-2" />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

// ───────────── Logger ─────────────

const mealForHour = (h: number): MealView["mealType"] => (h < 11 ? "BREAKFAST" : h < 15 ? "LUNCH" : h < 18 ? "SNACK" : "DINNER");
const opts = <K extends string>(labels: Record<K, string>, order?: readonly K[]) =>
  (order ?? (Object.keys(labels) as K[])).map((value) => ({ value, label: labels[value] }));

type Draft = {
  foodName: string;
  category: MealView["category"] | null;
  prep: MealView["prep"] | null;
  mealType: MealView["mealType"] | null;
  offered: string;
  eaten: MealView["eaten"] | null;
  enjoyment: MealView["enjoyment"] | null;
  allergen: Allergen | null;
  reaction: MealView["reaction"];
  reactionNotes: string;
  notes: string;
};
const EMPTY: Draft = {
  foodName: "",
  category: null,
  prep: null,
  mealType: null,
  offered: "",
  eaten: null,
  enjoyment: null,
  allergen: null,
  reaction: "NONE",
  reactionNotes: "",
  notes: "",
};

function MealLogger({ meals }: { meals: MealView[] }) {
  const pro = usePronouns();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<Draft>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useSubmitTransition();
  const when = useWhen();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  // Foods already logged first (most recent wins), then common first foods.
  const known = useMemo(() => {
    const m = new Map<string, { name: string; category: MealView["category"]; allergen?: string | null }>();
    for (const meal of meals) {
      const k = meal.foodName.toLowerCase();
      if (!m.has(k)) m.set(k, { name: meal.foodName, category: meal.category, allergen: meal.allergen });
    }
    for (const f of COMMON_FIRST_FOODS) if (!m.has(f.name.toLowerCase())) m.set(f.name.toLowerCase(), f);
    return m;
  }, [meals]);

  const pickFood = (name: string) => {
    const hit = known.get(name.trim().toLowerCase());
    setD((x) => ({
      ...x,
      foodName: name,
      category: hit ? hit.category : x.category,
      allergen: hit ? ((hit.allergen as Allergen | undefined) ?? null) : x.allergen,
    }));
  };
  const isNew = d.foodName.trim() !== "" && !meals.some((m) => m.foodName.toLowerCase() === d.foodName.trim().toLowerCase());

  function save() {
    setError(null);
    const missing = !d.foodName.trim()
      ? "Which food?"
      : !d.category
        ? "Choose a food group"
        : !d.prep
          ? "How was it prepared?"
          : !d.eaten
            ? `How much did ${pro.they} eat?`
            : !d.enjoyment
              ? `Did ${pro.they} like it?`
              : null;
    if (missing) return setError(missing);
    start(async () => {
      const iso = when.iso();
      const r = await logSolidMeal({
        timestamp: iso,
        mealType: d.mealType ?? mealForHour(new Date(iso).getHours()),
        foodName: d.foodName.trim(),
        foodCategory: d.category!,
        prepStyle: d.prep!,
        amountOffered: d.offered,
        amountEaten: d.eaten!,
        enjoyment: d.enjoyment!,
        allergenTag: d.allergen,
        reaction: d.reaction,
        reactionNotes: d.reactionNotes,
        notes: d.notes,
      });
      if (!r.ok) return setError(r.error);
      loggedToast(`${isNew ? `${d.foodName.trim()}, a first taste` : `Logged ${d.foodName.trim()}`} · ${r.by}`, () => removeSolidMeal(r.id));
      setD(EMPTY);
      when.reset();
      setOpen(false);
    });
  }

  const label = "mb-2 block text-label font-medium";
  return (
    <section aria-labelledby="log-meal">
      <Button type="button" onClick={() => setOpen(true)} className="h-12 w-full rounded-full text-[0.9375rem]">
        Log a meal
      </Button>
      <AdaptiveSheet open={open} onOpenChange={setOpen} tall>
        <div className="grid gap-6 px-5 pt-4 pb-6">
          <div className="flex items-baseline justify-between gap-4">
            <AdaptiveSheetTitle id="log-meal" className="font-serif text-title font-normal">
              Log a meal
            </AdaptiveSheetTitle>
            <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted-foreground hover:text-foreground">
              Cancel
            </button>
          </div>
          <AdaptiveSheetDescription className="sr-only">What {pro.they} ate, how much and how {pro.they} liked it</AdaptiveSheetDescription>

          <div>
            <label htmlFor="meal-food" className={label}>
              Food
              {isNew && <span className="ml-2 font-normal text-link">First time</span>}
            </label>
            <input
              id="meal-food"
              list="meal-foods"
              autoComplete="off"
              value={d.foodName}
              onChange={(e) => pickFood(e.target.value)}
              placeholder="Mashed banana"
              maxLength={80}
              className="h-11 w-full rounded-lg border border-input bg-surface px-3"
            />
            <datalist id="meal-foods">
              {[...known.values()].map((f) => (
                <option key={f.name} value={f.name} />
              ))}
            </datalist>
          </div>

          <div>
            <span className={label}>Food group</span>
            <Chips label="Food group" value={d.category} onChange={(v) => set("category", v)} options={opts(CATEGORY_LABEL, FOOD_CATEGORIES)} />
          </div>

          <div>
            <span className={label}>Prepared as</span>
            <Chips label="Prepared as" value={d.prep} onChange={(v) => set("prep", v)} options={opts(PREP_LABEL)} />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <span className={label}>{cap(pro.they)} ate</span>
              <Chips label={`${cap(pro.they)} ate`} value={d.eaten} onChange={(v) => set("eaten", v)} options={opts(EATEN_LABEL)} />
            </div>
            <div>
              <span className={label}>{cap(pro.they)}</span>
              <Chips label="Enjoyment" value={d.enjoyment} onChange={(v) => set("enjoyment", v)} options={opts(ENJOY_LABEL)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="meal-offered" className={label}>
                Offered <span className="font-normal text-muted-foreground">optional</span>
              </label>
              <input
                id="meal-offered"
                value={d.offered}
                onChange={(e) => set("offered", e.target.value)}
                placeholder="2 tbsp"
                maxLength={40}
                className="h-11 w-full rounded-lg border border-input bg-surface px-3"
              />
            </div>
            <div>
              <span className={label}>Meal</span>
              <select
                aria-label="Meal"
                value={d.mealType ?? ""}
                onChange={(e) => set("mealType", (e.target.value || null) as Draft["mealType"])}
                className="h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm"
              >
                <option value="">By time of day</option>
                {opts(MEAL_LABEL).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className={label}>
              Allergen <span className="font-normal text-muted-foreground">optional</span>
            </span>
            <Chips
              label="Allergen"
              allowNone
              value={d.allergen}
              onChange={(v) => set("allergen", v)}
              options={ALLERGENS.map((a) => ({ value: a, label: a }))}
            />
          </div>

          <div>
            <span className={label}>Reaction</span>
            <Chips label="Reaction" value={d.reaction} onChange={(v) => set("reaction", v ?? "NONE")} options={opts(REACTION_LABEL)} />
            {d.reaction !== "NONE" && (
              <textarea
                aria-label="What happened"
                value={d.reactionNotes}
                onChange={(e) => set("reactionNotes", e.target.value)}
                placeholder="What happened, and when"
                rows={2}
                maxLength={500}
                className="mt-3 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm"
              />
            )}
          </div>

          <WhenPicker when={when} id="meal-when" />

          {error && (
            <p role="alert" className="text-label text-destructive">
              {error}
            </p>
          )}
          <Button type="button" onClick={save} disabled={pending} className="h-12 rounded-full text-[0.9375rem]">
            {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
            Save meal
          </Button>
        </div>
      </AdaptiveSheet>
    </section>
  );
}

// ───────────── First foods ─────────────

function FirstFoods({ meals }: { meals: MealView[] }) {
  const firsts = meals.filter((m) => m.firstTime);
  const n = firsts.length;

  return (
    <section aria-labelledby="first-foods">
      <SectionTitle
        aside={
          <span className="font-serif text-title tabular-nums">
            <Rolling value={n} />
            <span className="text-muted-foreground"> / {FIRST_FOODS_GOAL}</span>
          </span>
        }
      >
        <span id="first-foods">First foods</span>
      </SectionTitle>
      <Progress value={Math.min(100, (n / FIRST_FOODS_GOAL) * 100)} aria-label={`${n} of ${FIRST_FOODS_GOAL} foods`} className="h-1.5 [&>*]:bg-lavender" />
      <div className="mt-5">
        <FirstFoodsBoard firsts={firsts} />
      </div>
    </section>
  );
}

// ───────────── Allergens ─────────────

function Allergens({ meals }: { meals: MealView[] }) {
  const rows = ALLERGENS.map((a) => {
    const of = meals.filter((m) => m.allergen === a);
    return {
      a,
      times: of.filter((m) => m.reaction === "NONE").length,
      reactions: of.filter((m) => m.reaction !== "NONE"),
    };
  });
  return (
    <section aria-labelledby="allergens">
      <SectionTitle>
        <span id="allergens">Common allergens</span>
      </SectionTitle>
      <ul className="grid grid-cols-2 border-t border-hairline sm:grid-cols-4">
        {rows.map((r) => (
          <li key={r.a} className="border-b border-hairline py-3 pr-3">
            <p className="flex items-center gap-1.5 text-sm">
              {r.times > 0 && r.reactions.length === 0 && <Check className="size-3.5 text-link" strokeWidth={2} aria-hidden />}
              {r.a}
            </p>
            <p className={cn("text-label tabular-nums", r.reactions.length ? "text-destructive" : "text-muted-foreground")}>
              {r.reactions.length
                ? `${r.reactions.length} ${r.reactions.length === 1 ? "reaction" : "reactions"}`
                : r.times
                  ? `${r.times} ${r.times === 1 ? "time" : "times"}`
                  : "Not yet"}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">{ALLERGEN_NOTE.text}</p>
      <SourceBadge {...ALLERGEN_NOTE} className="mt-2" />
    </section>
  );
}

// ───────────── Recent ─────────────

function RecentMeals({ meals }: { meals: MealView[] }) {
  const [shown, setShown] = useState(8);
  const [pending, start] = useSubmitTransition();
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!meals.length) return null;

  return (
    <section aria-labelledby="recent-meals">
      <SectionTitle>
        <span id="recent-meals">Recent meals</span>
      </SectionTitle>
      <ul className="divide-y divide-hairline border-t border-hairline">
        {meals.slice(0, shown).map((m) => (
          <li key={m.id} className="flex items-start gap-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                {m.foodName}
                {m.firstTime && <span className="ml-2 text-label text-link">First taste</span>}
              </p>
              <p className="text-label text-muted-foreground">
                <MealWhen iso={m.at} /> · {MEAL_LABEL[m.mealType]} · {PREP_LABEL[m.prep]} · {EATEN_LABEL[m.eaten]} · {ENJOY_LABEL[m.enjoyment]}
              </p>
              {m.reaction !== "NONE" && (
                <p className="text-label text-destructive">
                  {REACTION_LABEL[m.reaction]}
                  {m.reactionNotes ? `: ${m.reactionNotes}` : ""}
                </p>
              )}
            </div>
            <span className="pt-0.5 text-label text-muted-foreground">{m.by}</span>
            <button
              type="button"
              disabled={pending}
              onBlur={() => setConfirm(null)}
              onClick={() => {
                if (confirm !== m.id) return setConfirm(m.id);
                start(async () => {
                  const r = await removeSolidMeal(m.id);
                  if (!r.ok) toast.error("Couldn't delete that meal");
                  setConfirm(null);
                });
              }}
              aria-label={confirm === m.id ? "Tap again to delete" : "Delete meal"}
              className={cn(
                "tap relative -mt-1.5 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted",
                confirm === m.id && "text-destructive",
              )}
            >
              <Trash2 className="size-4" strokeWidth={1.5} />
            </button>
          </li>
        ))}
      </ul>
      {meals.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + 20)} className="mt-4 text-sm text-link underline-offset-4 hover:underline">
          Show more
        </button>
      )}
    </section>
  );
}

function MealWhen({ iso }: { iso: string }) {
  // Local time zone: render after hydration only.
  if (useNow() === null) return null;
  const d = new Date(iso);
  return (
    <time dateTime={iso}>
      {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(d)} {timeOf(iso)}
    </time>
  );
}

