import type { Metadata } from "next";
import { Suspense } from "react";

import { ChildForm } from "@/components/profile/child-form";
import { Skeleton } from "@/components/ui/skeleton";
import { cap, pronounsFor } from "@/lib/pronouns";
import { getChild, requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

async function Form() {
  const [, child] = await Promise.all([requireViewer(), getChild()]);
  const str = (v: { toString(): string } | null) => (v == null ? null : v.toString());
  const pro = child ? pronounsFor(child.pronouns) : null;

  return (
    <>
      {child ? (
        <h1 className="text-headline sm:text-display">{cap(pro!.their)} details</h1>
      ) : (
        <>
          <h1 className="text-headline sm:text-display">
            Let’s begin with <span className="italic text-link">your little one</span>
          </h1>
          <p className="mt-3 text-muted-foreground">Only the two of you can see this.</p>
        </>
      )}
      <div className="mt-4" />
      <ChildForm
      submitLabel={child ? "Save changes" : "Begin the story"}
      defaults={
        child
          ? {
              name: child.name,
              sex: child.sex,
              pronouns: child.pronouns,
              nickname: child.nickname,
              dateOfBirth: child.dateOfBirth.toISOString().slice(0, 10),
              timeOfBirth: child.timeOfBirth,
              birthWeightKg: str(child.birthWeightKg),
              birthLengthCm: str(child.birthLengthCm),
              birthHeadCm: str(child.birthHeadCm),
              bloodGroup: child.bloodGroup,
              vaccineSchedule: child.vaccineSchedule,
              pediatricianName: child.pediatricianName,
              pediatricianPhone: child.pediatricianPhone,
            }
          : { name: "" }
      }
      />
    </>
  );
}

export default function OnboardingPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 pt-[max(env(safe-area-inset-top),3rem)] sm:px-8">
      <Suspense
        fallback={
          <div className="grid gap-3 py-8">
            <Skeleton className="mb-6 h-12 w-3/4" />
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-11 rounded-lg" />
            <Skeleton className="h-11 rounded-lg" />
          </div>
        }
      >
        <Form />
      </Suspense>
    </main>
  );
}
