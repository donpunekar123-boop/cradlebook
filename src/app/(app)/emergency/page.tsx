import { Phone } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { NativeName } from "@/components/brand/name-meaning";
import { PrintButton } from "@/components/emergency/print-button";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { db } from "@/lib/db";
import { ageAt, formatDay } from "@/lib/format";
import { getUnits } from "@/lib/prefs";
import { getChild, requireViewer } from "@/lib/session";
import { formatWeight } from "@/lib/units";
import { cn } from "@/lib/utils";
import { bloodGroupLabel } from "@/lib/validation/child";
import { pronounsFor } from "@/lib/pronouns";

export const metadata = { title: "Emergency card" };

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
      <dt className="text-label text-muted-foreground">{term}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function Tel({ n, label }: { n: string; label?: string }) {
  return (
    <a href={`tel:${n.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2 text-lg tabular-nums underline-offset-4 hover:underline">
      <Phone className="size-4 text-link print:hidden" strokeWidth={1.5} />
      {label && <span className="text-muted-foreground">{label}</span>}
      {n}
    </a>
  );
}

const SEVERITY = { MILD: "Mild", MODERATE: "Moderate", SEVERE: "Severe" } as const;

async function Card() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) redirect("/onboarding");
  const pro = pronounsFor(child.pronouns);
  const [allergies, meds, lastWeight, units] = await Promise.all([
    db.allergy.findMany({ where: { childId: child.id }, orderBy: [{ severity: "desc" }, { allergen: "asc" }] }),
    db.healthLog.findMany({ where: { childId: child.id, type: "MEDICATION", endDate: null }, orderBy: { occurredAt: "desc" }, take: 10 }),
    db.growthRecord.findFirst({ where: { childId: child.id, weightKg: { not: null } }, orderBy: [{ measuredAt: "desc" }, { createdAt: "desc" }] }),
    getUnits(viewer.id),
  ]);
  const weight = lastWeight?.weightKg != null ? { kg: Number(lastWeight.weightKg), at: lastWeight.measuredAt } : child.birthWeightKg != null ? { kg: Number(child.birthWeightKg), at: child.dateOfBirth } : null;
  const today = new Date();

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 pt-4 pb-8 lg:pt-0">
        <div>
          <h1 className="text-headline sm:text-display">
            {child.name}
            <NativeName className="ml-3 text-title text-muted-foreground" />
          </h1>
          <p className="mt-2 text-muted-foreground tabular-nums">
            {ageAt(child.dateOfBirth, today)}, born {formatDay(child.dateOfBirth, { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <PrintButton />
          <Link href="/emergency/edit" className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
            Edit
          </Link>
        </div>
      </header>

      <dl className="divide-y divide-hairline border-y border-hairline">
        <Row term="Blood group">
          <span className="font-serif text-title">{child.bloodGroup === "UNKNOWN" ? "Not known" : bloodGroupLabel(child.bloodGroup)}</span>
        </Row>
        <Row term="Allergies">
          {allergies.length ? (
            <ul className="grid gap-2">
              {allergies.map((a) => (
                <li key={a.id}>
                  <span className={cn("font-medium", a.severity === "SEVERE" && "text-destructive")}>{a.allergen}</span>
                  <span className="text-muted-foreground">
                    {" · "}
                    {SEVERITY[a.severity]}
                    {a.reaction && `, ${a.reaction}`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-muted-foreground">None recorded</span>
          )}
        </Row>
        <Row term="Current medicines">
          {meds.length ? (
            <ul className="grid gap-2">
              {meds.map((m) => (
                <li key={m.id}>
                  <span className="font-medium">{m.medicationName ?? m.title}</span>
                  {(m.dosage || m.frequency) && <span className="text-muted-foreground"> · {[m.dosage, m.frequency].filter(Boolean).join(", ")}</span>}
                  {m.startDate && <span className="block text-label text-muted-foreground">Since {formatDay(m.startDate)}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-muted-foreground">None</span>
          )}
        </Row>
        {weight && (
          <Row term="Weight">
            <span className="tabular-nums">{formatWeight(weight.kg, units)}</span>
            <span className="ml-2 text-label text-muted-foreground">on {formatDay(weight.at)}</span>
          </Row>
        )}
        {(child.motherPhone || child.fatherPhone) && (
          <Row term="Parents">
            <div className="grid gap-1">
              {child.motherPhone && <Tel n={child.motherPhone} label="Mom" />}
              {child.fatherPhone && <Tel n={child.fatherPhone} label="Dad" />}
            </div>
          </Row>
        )}
        {(child.pediatricianName || child.pediatricianPhone) && (
          <Row term="Pediatrician">
            {child.pediatricianName && <p>{child.pediatricianName}</p>}
            {child.pediatricianPhone && <Tel n={child.pediatricianPhone} />}
          </Row>
        )}
        {(child.clinicName || child.clinicAddress) && (
          <Row term="Clinic">
            {child.clinicName && <p>{child.clinicName}</p>}
            {child.clinicAddress && <p className="whitespace-pre-line text-muted-foreground">{child.clinicAddress}</p>}
          </Row>
        )}
        {(child.insuranceProvider || child.insuranceNumber) && (
          <Row term="Insurance">
            {child.insuranceProvider && <p>{child.insuranceProvider}</p>}
            {child.insuranceNumber && <p className="tabular-nums text-muted-foreground">{child.insuranceNumber}</p>}
          </Row>
        )}
        {child.nationalId && (
          <Row term="ID number">
            <span className="tabular-nums">{child.nationalId}</span>
          </Row>
        )}
        {child.emergencyNotes && (
          <Row term="Notes">
            <p className="whitespace-pre-line">{child.emergencyNotes}</p>
          </Row>
        )}
      </dl>

      {!child.motherPhone && !child.fatherPhone && !child.pediatricianPhone && (
        <p className="mt-6 text-sm text-muted-foreground print:hidden">
          Add your phone numbers and {pro.their} doctor&apos;s so this card is useful to a sitter or a hospital.{" "}
          <Link href="/emergency/edit" className="text-link underline-offset-4 hover:underline">
            Add them
          </Link>
        </p>
      )}
    </>
  );
}

export default function EmergencyPage() {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Card />
      </Suspense>
    </div>
  );
}
