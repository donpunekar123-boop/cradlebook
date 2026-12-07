import { Suspense } from "react";

import { FeedingTabs } from "@/components/feeding/feeding-tabs";
import { GuidePanel } from "@/components/feeding/guide-panel";
import { MilkPanel } from "@/components/feeding/milk-panel";
import { SolidsPanel } from "@/components/feeding/solids-panel";
import { TipsPanel } from "@/components/feeding/tips-panel";
import { TABS, type FeedView, type MealView, type Tab } from "@/components/feeding/types";
import { Empty } from "@/components/shell/empty";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { DISCLAIMER, stageForMonths, type ReadinessSignKey } from "@/data/feeding-guide";
import { exactAge } from "@/lib/age";
import { lastBreastSide, listReadiness, listSolidMeals, recentMilkFeeds } from "@/lib/feeding";
import { getChild, requireViewer } from "@/lib/session";
import { PronounsProvider } from "@/components/profile/pronouns-context";

export const metadata = { title: "Feeding" };

const by = (p: "MOM" | "DAD") => (p === "MOM" ? "Mom" : "Dad");

async function Feeding({ searchParams }: { searchParams: PageProps<"/feeding">["searchParams"] }) {
  const [, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) return <Empty>Add your child’s profile first</Empty>;
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.value === sp.tab)?.value ?? "milk") as Tab;

  const [feedRows, side, mealRows, readyRows] = await Promise.all([
    recentMilkFeeds(child.id),
    lastBreastSide(child.id),
    listSolidMeals(child.id, { take: 5000 }),
    listReadiness(child.id),
  ]);

  const feeds: FeedView[] = feedRows.map((f) => ({
    id: f.id,
    at: f.timestamp.toISOString(),
    type: f.type,
    amountMl: f.amountMl,
    minutes: f.durationMinutes,
    by: by(f.loggedBy),
    notes: f.notes,
  }));
  const meals: MealView[] = mealRows.map((m) => ({
    id: m.id,
    at: m.timestamp.toISOString(),
    mealType: m.mealType,
    foodName: m.foodName,
    category: m.foodCategory,
    prep: m.prepStyle,
    offered: m.amountOffered,
    eaten: m.amountEaten,
    enjoyment: m.enjoyment,
    firstTime: m.isFirstTime,
    allergen: m.allergenTag,
    reaction: m.reaction,
    reactionNotes: m.reactionNotes,
    by: by(m.loggedBy),
  }));
  const readiness = readyRows.filter((r) => r.checked).map((r) => r.sign as ReadinessSignKey);
  const age = exactAge(child.dateOfBirth);
  const months = age.years * 12 + age.months;

  return (
    <PronounsProvider value={child.pronouns}>
      <FeedingTabs
        initial={tab}
        panels={{
          milk: <MilkPanel feeds={feeds} lastSide={side} />,
          solids: <SolidsPanel meals={meals} readiness={readiness} ageMonths={months} />,
          guide: <GuidePanel initialStage={stageForMonths(months)} beforeSolids={months < 6} />,
          tips: <TipsPanel />,
        }}
      />
    </PronounsProvider>
  );
}

export default function FeedingPage({ searchParams }: PageProps<"/feeding">) {
  return (
    <>
      <PageHeader title="Feeding" />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <Feeding searchParams={searchParams} />
      </Suspense>
      <footer className="mt-20 border-t border-hairline pt-6 text-label text-muted-foreground">{DISCLAIMER}</footer>
    </>
  );
}
