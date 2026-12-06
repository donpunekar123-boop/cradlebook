"use client";

import { Search } from "lucide-react";
import { useState } from "react";

import {
  AVOID_UNDER_ONE,
  GUIDE_FOODS,
  STAGE_NOTES,
  STAGES,
  type GuideFood,
  type StageKey,
} from "@/data/feeding-guide";

import { Chips, SectionTitle, Segmented, SourceBadge } from "./shared";
import { CATEGORY_LABEL } from "./types";

const CATEGORIES = ["GRAIN", "PROTEIN", "VEGETABLE", "FRUIT", "DAIRY"] as const satisfies GuideFood["category"][];

export function GuidePanel({ initialStage, beforeSolids }: { initialStage: StageKey; beforeSolids: boolean }) {
  const [stageKey, setStage] = useState<StageKey>(initialStage);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GuideFood["category"] | null>(null);
  const stage = STAGES.find((s) => s.key === stageKey)!;

  const q = query.trim().toLowerCase();
  const foods = GUIDE_FOODS.filter(
    (f) =>
      (!category || f.category === category) &&
      (!q || f.name.toLowerCase().includes(q) || f.aliases.some((a) => a.includes(q))),
  );

  return (
    <div className="grid gap-12">
      <section aria-labelledby="stage">
        <h2 id="stage" className="sr-only">
          Stage
        </h2>
        <Segmented
          label="Age"
          value={stageKey}
          onChange={setStage}
          size="lg"
          options={STAGES.map((s) => ({ value: s.key, label: s.label }))}
        />
        {beforeSolids && <p className="mt-3 text-label text-muted-foreground">Solids usually start at about 6 months.</p>}
        <dl className="mt-6 grid gap-5 sm:grid-cols-3 sm:gap-8">
          {(
            [
              ["Texture", stage.texture],
              ["How often", stage.meals],
              ["How much", stage.amount],
            ] as const
          ).map(([t, v]) => (
            <div key={t} className="border-t border-hairline pt-3">
              <dt className="text-label text-muted-foreground">{t}</dt>
              <dd className="mt-1 font-serif text-lg leading-snug">{v}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-6 grid gap-2 text-sm text-muted-foreground">
          {STAGE_NOTES.map((n) => (
            <li key={n.text}>
              {n.text} <SourceBadge {...n} className="ml-1 align-baseline" />
            </li>
          ))}
        </ul>
        <SourceBadge {...stage} className="mt-4" />
      </section>

      <section aria-labelledby="what-to-give">
        <SectionTitle>
          <span id="what-to-give">What to give</span>
        </SectionTitle>
        <div className="grid gap-3">
          <label className="relative">
            <span className="sr-only">Search foods</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search, e.g. dal, ragi, egg"
              className="h-11 w-full rounded-lg border border-input bg-surface pr-3 pl-9"
            />
          </label>
          <Chips
            label="Food group"
            allowNone
            value={category}
            onChange={setCategory}
            options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
          />
        </div>

        {foods.length ? (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {foods.map((f) => (
              <FoodCard key={f.name} food={f} stage={stageKey} />
            ))}
          </ul>
        ) : (
          <p className="mt-6 border-t border-hairline pt-6 text-sm text-muted-foreground">No foods match.</p>
        )}
      </section>

      <section aria-labelledby="avoid" className="rounded-2xl bg-surface-sunken p-5 sm:p-6">
        <h2 id="avoid" className="mb-4 font-serif text-title">
          Not before the first birthday
        </h2>
        <ul className="divide-y divide-hairline">
          {AVOID_UNDER_ONE.map((a) => (
            <li key={a.title} className="py-3 first:pt-0 last:pb-0">
              <p className="text-sm font-medium">{a.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{a.detail}</p>
              <SourceBadge {...a} className="mt-1" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function FoodCard({ food: f, stage }: { food: GuideFood; stage: StageKey }) {
  const prep = f.prep[stage] ?? f.prep["6-8"];
  const serving = STAGES.find((s) => s.key === stage)!.amount;
  return (
    <li className="flex flex-col rounded-2xl border border-hairline bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-serif text-xl">{f.name}</h3>
        {f.allergen && <span className="text-label text-muted-foreground">Allergen</span>}
      </div>
      <dl className="mt-3 grid gap-3 text-sm">
        <div>
          <dt className="text-label text-muted-foreground">Best age</dt>
          <dd>{f.bestAge}</dd>
        </div>
        <div>
          <dt className="text-label text-muted-foreground">How to prepare</dt>
          <dd>{prep}</dd>
        </div>
        <div>
          <dt className="text-label text-muted-foreground">Serving</dt>
          <dd>{serving}</dd>
        </div>
        {f.why && <dd className="text-muted-foreground">{f.why}</dd>}
      </dl>
      <SourceBadge {...f} className="mt-auto pt-4" />
    </li>
  );
}
