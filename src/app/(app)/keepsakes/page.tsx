import { Suspense } from "react";

import { KeepsakeTabs } from "@/components/keepsakes/keepsake-tabs";
import { Letters, type LetterView } from "@/components/keepsakes/letters";
import { KEEPSAKE_TABS, type KeepsakeTab } from "@/components/keepsakes/tabs";
import { TeethingMap, type ToothView } from "@/components/keepsakes/teething-map";
import { Voices, type VoiceView } from "@/components/keepsakes/voices";
import { Empty } from "@/components/shell/empty";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { ageAt, formatDay } from "@/lib/format";
import { listAudio, listLetters, listTeeth } from "@/lib/keepsakes";
import { getChild, requireViewer } from "@/lib/session";
import { PronounsProvider } from "@/components/profile/pronouns-context";
import { pronounsFor } from "@/lib/pronouns";

export const metadata = { title: "Keepsakes" };

const label = (p: "MOM" | "DAD") => (p === "MOM" ? ("Mom" as const) : ("Dad" as const));
const day = (d: Date) => d.toISOString().slice(0, 10);

/** "in 4 years", "in 7 months", "in 12 days", "tomorrow". */
function opensIn(from: Date, to: Date) {
  const days = Math.ceil((to.getTime() - from.getTime()) / 86_400_000);
  if (days <= 1) return "tomorrow";
  const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth()) - (to.getUTCDate() < from.getUTCDate() ? 1 : 0);
  if (months >= 24) return `in ${Math.floor(months / 12)} years`;
  if (months >= 12) return months === 12 ? "in a year" : `in a year and ${months - 12} ${months - 12 === 1 ? "month" : "months"}`;
  if (months >= 2) return `in ${months} months`;
  return `in ${days} days`;
}

async function Keepsakes({ searchParams }: { searchParams: PageProps<"/keepsakes">["searchParams"] }) {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) return <Empty>Add your child’s profile first</Empty>;
  const pro = pronounsFor(child.pronouns);
  const sp = await searchParams;
  const tab = (KEEPSAKE_TABS.find((t) => t.value === sp.tab)?.value ?? "teeth") as KeepsakeTab;
  const now = new Date();
  const me = viewer.role === "mother" ? ("Mom" as const) : ("Dad" as const);

  const [teethRows, audioRows, letterRows] = await Promise.all([listTeeth(child.id), listAudio(child.id), listLetters(child.id)]);

  const teeth: ToothView[] = teethRows.map((t) => ({
    code: t.toothCode,
    status: t.status,
    eruptedDate: t.eruptedDate ? day(t.eruptedDate) : null,
    symptoms: t.symptoms,
    remedyNotes: t.remedyNotes,
    by: label(t.loggedBy),
  }));
  const voices: VoiceView[] = audioRows.map((a) => ({
    id: a.id,
    title: a.title,
    category: a.category,
    recordedAt: a.recordedAt.toISOString(),
    date: formatDay(a.recordedAt),
    age: a.recordedAt < child.dateOfBirth ? `before ${pro.they} ${pro.was} born` : ageAt(child.dateOfBirth, a.recordedAt),
    seconds: a.durationSeconds,
    by: label(a.loggedBy),
    notes: a.notes,
  }));
  const letters: LetterView[] = letterRows.map((l) => ({
    id: l.id,
    title: l.title,
    body: l.body,
    written: formatDay(l.writtenAt),
    author: label(l.author),
    mine: label(l.author) === me,
    sealed: l.isSealed,
    locked: l.locked,
    unlock: l.unlockDate ? day(l.unlockDate) : null,
    unlockLabel: l.unlockDate ? formatDay(l.unlockDate) : null,
    opensIn: l.locked && l.unlockDate ? opensIn(now, l.unlockDate) : null,
  }));

  const dob = day(child.dateOfBirth);
  const today = day(now);
  return (
    <PronounsProvider value={child.pronouns}>
      <KeepsakeTabs
        initial={tab}
        panels={{
          teeth: <TeethingMap teeth={teeth} dob={dob} today={today} me={me} />,
          voices: <Voices recordings={voices} />,
          letters: <Letters letters={letters} dob={dob} today={today} name={child.nickname || child.name} />,
        }}
      />
    </PronounsProvider>
  );
}

export default function KeepsakesPage({ searchParams }: PageProps<"/keepsakes">) {
  return (
    <>
      <PageHeader title="Keepsakes" />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <Keepsakes searchParams={searchParams} />
      </Suspense>
    </>
  );
}
