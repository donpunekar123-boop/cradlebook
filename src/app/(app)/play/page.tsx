import { PronounsProvider } from "@/components/profile/pronouns-context";
import { Suspense } from "react";

import { MilestonesPanel } from "@/components/play/milestones-panel";
import { Passport } from "@/components/play/passport";
import { PlayTabs } from "@/components/play/play-tabs";
import { TodayPlay } from "@/components/play/today-play";
import { ToyShelf } from "@/components/play/toy-shelf";
import { PLAY_TABS, type PlayTab } from "@/components/play/types";
import { Empty } from "@/components/shell/empty";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { db } from "@/lib/db";
import { listMilestoneProgress, listPlaySessions, listToys, recentlyPlayedIds } from "@/lib/play";
import { getChild, requireViewer } from "@/lib/session";

export const metadata = { title: "Play" };

const label = (p: "MOM" | "DAD") => (p === "MOM" ? ("Mom" as const) : ("Dad" as const));

async function Play({ searchParams }: { searchParams: PageProps<"/play">["searchParams"] }) {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) return <Empty>Add your child’s profile first</Empty>;
  const sp = await searchParams;
  const tab = (PLAY_TABS.find((t) => t.value === sp.tab)?.value ?? "today") as PlayTab;
  const me = viewer.role === "mother" ? ("Mom" as const) : ("Dad" as const);

  const [sessionRows, recent, progressRows, toyRows, photos, audios] = await Promise.all([
    listPlaySessions(child.id, 300),
    recentlyPlayedIds(child.id),
    listMilestoneProgress(child.id),
    listToys(child.id),
    db.mediaItem.findMany({
      where: { childId: child.id, kind: "PHOTO", healthLogs: { none: {} }, vaccineDoses: { none: {} } },
      orderBy: [{ takenAt: "desc" }, { createdAt: "desc" }],
      take: 60,
      select: { id: true },
    }),
    db.audioKeepsake.findMany({ where: { childId: child.id }, orderBy: { recordedAt: "desc" }, select: { id: true, title: true } }),
  ]);

  const sessions = sessionRows.map((s) => ({
    id: s.id,
    activityId: s.activityId,
    at: s.playedAt.toISOString(),
    enjoyment: s.enjoyment,
    whatLitHerUp: s.whatLitHerUp,
    everydayCue: s.everydayCue,
    by: label(s.loggedBy),
  }));
  const progress = progressRows.map((p) => ({
    code: p.milestoneCode,
    status: p.status,
    observedDate: p.observedDate ? p.observedDate.toISOString().slice(0, 10) : null,
    photoId: p.linkedPhoto?.id ?? null,
    audio: p.linkedAudio ? { id: p.linkedAudio.id, title: p.linkedAudio.title } : null,
    notes: p.notes,
    by: label(p.loggedBy),
  }));
  const toys = toyRows.map((t) => ({
    id: t.id,
    name: t.name,
    brandOrSource: t.brandOrSource,
    pillar: t.pillar,
    ageRangeMonths: t.ageRangeMonths,
    status: t.status,
    lastRotatedAt: t.lastRotatedAt?.toISOString() ?? null,
    notes: t.notes,
  }));
  const dob = child.dateOfBirth.toISOString().slice(0, 10);

  return (
    <PronounsProvider value={child.pronouns}>
    <PlayTabs
      initial={tab}
      panels={{
        today: <TodayPlay dob={dob} recent={recent} sessions={sessions} me={me} />,
        milestones: <MilestonesPanel dob={dob} progress={progress} photos={photos} audios={audios} me={me} />,
        passport: <Passport sessions={sessions} />,
        shelf: <ToyShelf toys={toys} />,
      }}
    />
    </PronounsProvider>
  );
}

export default function PlayPage({ searchParams }: PageProps<"/play">) {
  return (
    <>
      <PageHeader title="Play" />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <Play searchParams={searchParams} />
      </Suspense>
    </>
  );
}
