import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AddLink } from "@/components/dashboard/add-link";
import { GrowthChart } from "@/components/growth/growth-chart";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { UnitsToggle } from "@/components/units/units-toggle";
import { db } from "@/lib/db";
import { ageAt, formatDay } from "@/lib/format";
import { buildSeries, type Measurement } from "@/lib/growth-chart";
import { getUnits } from "@/lib/prefs";
import { getChild, requireViewer } from "@/lib/session";
import { formatLength, formatWeight } from "@/lib/units";
import { percentileLabel, zScore } from "@/lib/who";
import { pronounsFor } from "@/lib/pronouns";

export const metadata = { title: "Growth" };

const DAY_MS = 86_400_000;

async function Growth() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) redirect("/onboarding");
  const pro = pronounsFor(child.pronouns);
  const [rows, units] = await Promise.all([
    db.growthRecord.findMany({ where: { childId: child.id }, orderBy: [{ measuredAt: "desc" }, { createdAt: "desc" }] }),
    getUnits(viewer.id),
  ]);

  const dob = child.dateOfBirth;
  const n = (v: unknown) => (v == null ? null : Number(v));
  const birth: Measurement & { id: string } = {
    id: "birth",
    at: dob,
    weightKg: n(child.birthWeightKg),
    heightCm: n(child.birthLengthCm),
    headCm: n(child.birthHeadCm),
  };
  const all = [...rows.map((r) => ({ id: r.id, at: r.measuredAt, weightKg: n(r.weightKg), heightCm: n(r.heightCm), headCm: n(r.headCm) })), birth];

  const now = new Date();
  const todayDay = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - dob.getTime()) / DAY_MS);
  const short = (d: Date) => formatDay(d, { day: "numeric", month: "short", year: "numeric" });
  const series = (["weight", "length", "head"] as const).map((ind) =>
    buildSeries(child.sex, ind, dob, all, units, todayDay, (v) => (ind === "weight" ? formatWeight(v, units) : formatLength(v, units)), short),
  );
  const pct = (ind: "weight" | "length" | "head", at: Date, v: number | null) => {
    if (v == null) return null;
    const z = zScore(child.sex, ind, Math.round((at.getTime() - dob.getTime()) / DAY_MS), v);
    return z == null ? null : percentileLabel(z);
  };
  const dash = <span className="text-muted-foreground" aria-label="Not measured">—</span>;
  const Cell = ({ text, p, className = "" }: { text: string | null; p: string | null; className?: string }) => (
    <td className={`py-3.5 text-right align-top ${className}`}>
      {text ?? dash}
      {p && <span className="block text-label text-muted-foreground">{p}</span>}
    </td>
  );

  return (
    <>
      {todayDay > 1856 && (
        <p className="mb-6 text-sm text-muted-foreground">The WHO standards cover birth to five years; the chart stops there.</p>
      )}
      <GrowthChart series={series} name={child.nickname || child.name} sex={child.sex} />

      <h2 className="mt-14 mb-2 font-serif text-title">Measurements</h2>
      <table className="w-full border-t border-hairline text-sm tabular-nums">
        <thead>
          <tr className="text-left text-label text-muted-foreground">
            <th scope="col" className="py-3 font-normal">Date</th>
            <th scope="col" className="py-3 text-right font-normal">Weight</th>
            <th scope="col" className="py-3 text-right font-normal">Length</th>
            <th scope="col" className="hidden py-3 text-right font-normal sm:table-cell">Head</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline border-t border-hairline">
          {all.map((r) => (
            <tr key={r.id}>
              <td className="py-3.5 pr-3 align-top">
                <span className="block">{formatDay(r.at)}</span>
                <span className="text-label text-muted-foreground">{r.id === "birth" ? "Birth" : ageAt(dob, r.at)}</span>
              </td>
              <Cell text={r.weightKg == null ? null : formatWeight(r.weightKg, units)} p={pct("weight", r.at, r.weightKg)} />
              <Cell text={r.heightCm == null ? null : formatLength(r.heightCm, units)} p={pct("length", r.at, r.heightCm)} />
              <Cell text={r.headCm == null ? null : formatLength(r.headCm, units)} p={pct("head", r.at, r.headCm)} className="hidden sm:table-cell" />
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">
          Only {pro.their} birth measurements so far. <AddLink kind="measurement">Add a measurement</AddLink>
        </p>
      )}
    </>
  );
}

async function Units() {
  const viewer = await requireViewer();
  return <UnitsToggle units={await getUnits(viewer.id)} id="growth-units" />;
}

export default function GrowthPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Growth">
        <Suspense fallback={<Skeleton className="h-9 w-36 rounded-full" />}>
          <Units />
        </Suspense>
      </PageHeader>
      <Suspense
        fallback={
          <>
            <Skeleton className="h-96 rounded-lg bg-surface-sunken" />
            <ListSkeleton />
          </>
        }
      >
        <Growth />
      </Suspense>
    </div>
  );
}
