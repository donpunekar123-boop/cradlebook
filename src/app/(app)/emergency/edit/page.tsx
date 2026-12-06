import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AllergyEditor, EmergencyForm } from "@/components/emergency/emergency-form";
import { ListSkeleton } from "@/components/shell/list-skeleton";
import { db } from "@/lib/db";
import { getChild, requireViewer } from "@/lib/session";
import { PronounsProvider } from "@/components/profile/pronouns-context";

export const metadata = { title: "Edit emergency card" };

async function Editor() {
  await requireViewer();
  const child = await getChild();
  if (!child) redirect("/onboarding");
  const allergies = await db.allergy.findMany({ where: { childId: child.id }, orderBy: { createdAt: "asc" } });
  const v = (s: string | null) => s ?? undefined;
  return (
    <PronounsProvider value={child.pronouns}>
      <>
        <AllergyEditor allergies={allergies.map((a) => ({ id: a.id, allergen: a.allergen, reaction: a.reaction, severity: a.severity }))} />
        <EmergencyForm
          defaults={{
            motherPhone: v(child.motherPhone),
            fatherPhone: v(child.fatherPhone),
            pediatricianName: v(child.pediatricianName),
            pediatricianPhone: v(child.pediatricianPhone),
            clinicName: v(child.clinicName),
            clinicAddress: v(child.clinicAddress),
            insuranceProvider: v(child.insuranceProvider),
            insuranceNumber: v(child.insuranceNumber),
            nationalId: v(child.nationalId),
            emergencyNotes: v(child.emergencyNotes),
          }}
        />
      </>
    </PronounsProvider>
  );
}

export default function EditEmergencyPage() {
  return (
    <div className="max-w-2xl">
      <header className="flex h-14 items-center">
        <Link
          href="/emergency"
          className="-ml-2 flex items-center gap-1 rounded-full py-2 pr-3 pl-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-5" strokeWidth={1.5} />
          Emergency card
        </Link>
      </header>
      <h1 className="mt-4 mb-4 text-headline sm:text-display">Edit</h1>
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Editor />
      </Suspense>
    </div>
  );
}
