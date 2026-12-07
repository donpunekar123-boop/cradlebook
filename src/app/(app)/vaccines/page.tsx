import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

import { ListSkeleton } from "@/components/shell/list-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import type { DoseView, VisitView } from "@/components/vaccines/types";
import { VaccineTimeline } from "@/components/vaccines/vaccine-timeline";
import { db } from "@/lib/db";
import { formatDay } from "@/lib/format";
import { getChild, requireViewer } from "@/lib/session";
import { ageLabel, doseState, getSchedule, utcToday } from "@/lib/vaccines";

import { setUpSchedule } from "./actions";
import { cap, pronounsFor } from "@/lib/pronouns";
import { Rolling } from "@/components/motion/rolling";

export const metadata = { title: "Vaccines" };

const ymd = (d: Date) => d.toISOString().slice(0, 10);

async function Schedule() {
  const [, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) redirect("/onboarding");
  const pro = pronounsFor(child.pronouns);
  const schedule = getSchedule(child.vaccineSchedule);
  const records = await db.vaccineRecord.findMany({
    where: { childId: child.id },
    orderBy: [{ dueDate: "asc" }, { sortOrder: "asc" }],
    include: { attachments: { select: { id: true, originalName: true, mimeType: true, thumbnailKey: true }, orderBy: { createdAt: "asc" } } },
  });

  if (!records.length) {
    return (
      <div className="border-t border-hairline pt-6 text-sm text-muted-foreground">
        {schedule ? (
          <form action={setUpSchedule}>
            {cap(pro.their)} {schedule.name} schedule, laid out from {pro.their} date of birth.{" "}
            <button type="submit" className="text-link underline-offset-4 hover:underline">
              Set it up
            </button>
          </form>
        ) : (
          <p>No schedule chosen.</p>
        )}
      </div>
    );
  }

  const today = utcToday();
  const meta = new Map(schedule?.doses.map((d) => [`${d.code}|${d.dose}`, d]));
  const views: (DoseView & { ageDays: number; at?: string })[] = records.map((r) => {
    const m = meta.get(`${r.vaccineCode}|${r.doseLabel}`);
    return {
      id: r.id,
      name: r.vaccineName,
      dose: r.doseLabel,
      window: m?.window,
      at: m?.at,
      ageDays: r.recommendedAgeDays,
      due: ymd(r.dueDate),
      dueLabel: formatDay(r.dueDate),
      state: doseState(r.status, r.dueDate, today),
      administeredAt: r.administeredAt ? ymd(r.administeredAt) : undefined,
      givenLabel: r.administeredAt ? formatDay(r.administeredAt, { day: "numeric", month: "short", year: "numeric" }) : undefined,
      clinicName: r.clinicName ?? undefined,
      batchNumber: r.batchNumber ?? undefined,
      notes: r.notes ?? undefined,
      attachments: r.attachments.map((a) => ({ id: a.id, name: a.originalName ?? "File", mime: a.mimeType, thumb: !!a.thumbnailKey })),
    };
  });

  const visits: VisitView[] = [];
  for (const v of views) {
    const key = `${v.due}|${v.ageDays}`;
    let visit = visits.at(-1);
    if (!visit || visit.key !== key) {
      visit = { key, age: v.at ? ageLabel(v.at) : `${v.ageDays} days`, dueLabel: v.dueLabel, state: "upcoming", doses: [] };
      visits.push(visit);
    }
    visit.doses.push(v);
  }
  for (const v of visits) {
    const s = v.doses.map((d) => d.state);
    v.state = s.every((x) => x === "given" || x === "skipped")
      ? "done"
      : s.includes("overdue")
        ? "overdue"
        : s.includes("due")
          ? "due"
          : "upcoming";
  }

  const given = views.filter((v) => v.state === "given").length;
  const overdue = views.filter((v) => v.state === "overdue").length;
  const next = visits.find((v) => v.state !== "done");

  return (
    <>
      <dl className="mb-10 grid grid-cols-2 gap-6 border-y border-hairline py-5 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-label text-muted-foreground">Next</dt>
          <dd className="mt-1 tabular-nums">{next ? `${next.age}, ${next.dueLabel}` : "All recorded"}</dd>
        </div>
        <div>
          <dt className="text-label text-muted-foreground">Recorded</dt>
          <dd className="mt-1 tabular-nums">
            <Rolling value={given} /> of {views.length}
            {views.length > 0 && (
              <span className="text-muted-foreground">
                {" · "}
                <Rolling value={Math.round((given / views.length) * 100)} suffix="%" />
              </span>
            )}
          </dd>
        </div>
        {overdue > 0 && (
          <div>
            <dt className="text-label text-muted-foreground">Overdue</dt>
            <dd className="mt-1 text-destructive tabular-nums">{overdue}</dd>
          </div>
        )}
      </dl>

      <VaccineTimeline visits={visits} />

      {schedule && (
        <p className="mt-14 border-t border-hairline pt-5 text-label text-muted-foreground">
          {schedule.title}, {schedule.asOf}. {schedule.note}{" "}
          <Link href="/onboarding" className="tap-y relative underline underline-offset-4 hover:text-foreground">
            Change schedule
          </Link>
        </p>
      )}
    </>
  );
}

export default function VaccinesPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Vaccines" />
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Schedule />
      </Suspense>
    </div>
  );
}
