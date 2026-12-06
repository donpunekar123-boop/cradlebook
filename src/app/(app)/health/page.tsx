import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AddLink } from "@/components/dashboard/add-link";
import { HealthList } from "@/components/health/health-list";
import type { HealthEntryView } from "@/components/health/types";
import { Attachments } from "@/components/media/attachments";
import { Empty } from "@/components/shell/empty";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { parentLabelFor } from "@/lib/allowlist";
import { db } from "@/lib/db";
import { formatDay } from "@/lib/format";
import { getChild, requireViewer } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Health" };

const KIND_LABEL: Record<string, string> = {
  NOTE: "Note",
  TEMPERATURE: "Temperature",
  SYMPTOM: "Symptom",
  DOCTOR_VISIT: "Visit",
  MEDICATION: "Medicine",
  ALLERGY_REACTION: "Reaction",
};
const FILTERS = [
  { key: "all", label: "All" },
  { key: "TEMPERATURE", label: "Temperature" },
  { key: "MEDICATION", label: "Medicine" },
  { key: "DOCTOR_VISIT", label: "Visits" },
  { key: "SYMPTOM", label: "Symptoms" },
  { key: "NOTE", label: "Notes" },
  { key: "files", label: "Files" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

const attachmentSelect = { select: { id: true, originalName: true, mimeType: true, thumbnailKey: true }, orderBy: { createdAt: "asc" as const } };
const toView = (a: { id: string; originalName: string | null; mimeType: string; thumbnailKey: string | null }) => ({
  id: a.id,
  name: a.originalName ?? "File",
  mime: a.mimeType,
  thumb: !!a.thumbnailKey,
});

function Filters({ active }: { active: FilterKey }) {
  return (
    <nav aria-label="Filter" className="-mx-5 mb-6 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1">
        {FILTERS.map((f) => (
          <li key={f.key}>
            <Link
              href={f.key === "all" ? "/health" : `/health?type=${f.key}`}
              aria-current={active === f.key ? "page" : undefined}
              scroll={false}
              className={cn(
                "block rounded-full px-3.5 py-1.5 text-label font-medium transition-colors",
                active === f.key ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {f.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function Files({ childId }: { childId: string }) {
  const media = await db.mediaItem.findMany({
    where: { childId, source: "UPLOAD", OR: [{ healthLogs: { some: {} } }, { vaccineDoses: { some: {} } }] },
    orderBy: { createdAt: "desc" },
    select: {
      ...attachmentSelect.select,
      createdAt: true,
      healthLogs: { select: { title: true, occurredAt: true }, take: 1 },
      vaccineDoses: { select: { vaccineName: true, doseLabel: true }, take: 1 },
    },
  });
  if (!media.length) return <Empty>No prescriptions, reports or vaccine cards yet. Attach them to a health entry or a vaccine dose.</Empty>;
  return (
    <ul className="divide-y divide-hairline border-t border-hairline">
      {media.map((m) => {
        const h = m.healthLogs[0];
        const v = m.vaccineDoses[0];
        return (
          <li key={m.id} className="flex items-center gap-4 py-3">
            <div className="w-16 shrink-0">
              <Attachments items={[toView(m)]} />
            </div>
            <div className="min-w-0">
              <a href={`/api/media/${m.id}`} target="_blank" rel="noopener" className="block truncate hover:underline">
                {m.originalName ?? "File"}
              </a>
              <p className="truncate text-label text-muted-foreground">
                {h ? `${h.title}, ${formatDay(h.occurredAt)}` : v ? `${v.vaccineName}, ${v.doseLabel.toLowerCase()}` : formatDay(m.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

async function Timeline({ searchParams }: { searchParams: PageProps<"/health">["searchParams"] }) {
  await requireViewer();
  const child = await getChild();
  if (!child) redirect("/onboarding");
  const raw = (await searchParams).type;
  const active = (FILTERS.find((f) => f.key === raw)?.key ?? "all") as FilterKey;

  if (active === "files") {
    return (
      <>
        <Filters active={active} />
        <Files childId={child.id} />
      </>
    );
  }

  const logs = await db.healthLog.findMany({
    where: { childId: child.id, ...(active !== "all" ? { type: active } : {}) },
    orderBy: { occurredAt: "desc" },
    take: 200,
    include: { author: { select: { email: true } }, attachments: attachmentSelect },
  });

  const entries: HealthEntryView[] = logs.map((h) => {
    const details = [
      h.dosage && { term: "Dose", value: h.dosage },
      h.frequency && { term: "How often", value: h.frequency },
      h.type === "MEDICATION" && h.startDate && {
        term: h.endDate ? "Taken" : "Since",
        value: h.endDate ? `${formatDay(h.startDate, { day: "numeric", month: "short" })} to ${formatDay(h.endDate)}` : formatDay(h.startDate),
      },
      h.doctorName && { term: "Doctor", value: h.doctorName },
      h.clinicName && { term: "Clinic", value: h.clinicName },
      h.diagnosis && { term: "Diagnosis", value: h.diagnosis },
    ].filter(Boolean) as { term: string; value: string }[];
    return {
      id: h.id,
      type: h.type,
      kind: KIND_LABEL[h.type] ?? h.type,
      at: h.occurredAt.toISOString(),
      title: h.title,
      temperatureC: h.temperatureC != null ? Number(h.temperatureC) : null,
      description: h.description,
      details,
      author: parentLabelFor(h.author?.email),
      attachments: h.attachments.map(toView),
      medication: h.type === "MEDICATION" ? { current: !h.endDate } : undefined,
    };
  });

  return (
    <>
      <Filters active={active} />
      {entries.length ? (
        <HealthList entries={entries} />
      ) : (
        <Empty>
          {active === "all" ? "Nothing logged." : `No ${FILTERS.find((f) => f.key === active)!.label.toLowerCase()} entries.`}{" "}
          <AddLink kind="health">Add a note</AddLink>
        </Empty>
      )}
    </>
  );
}

export default function HealthPage({ searchParams }: PageProps<"/health">) {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Health" />
      <Suspense fallback={<ListSkeleton />}>
        <Timeline searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
