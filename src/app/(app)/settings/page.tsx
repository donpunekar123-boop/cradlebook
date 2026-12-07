import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { PARENT_LABEL } from "@/lib/allowlist";
import { preferenceOf } from "@/lib/prefs";
import { cap, pronounsFor } from "@/lib/pronouns";
import { getChild, requireViewer } from "@/lib/session";
import { signOutEverywhere } from "./actions";
import { UnitsToggle } from "@/components/units/units-toggle";
import { Appearance } from "./appearance";
import { PinSettings } from "./pin-settings";
import { Vibration } from "./vibration";

export const metadata: Metadata = { title: "Settings" };

const row = "flex min-h-16 items-center justify-between gap-4 py-4";

async function Content() {
  const viewer = await requireViewer();
  const [pref, child] = await Promise.all([preferenceOf(viewer.id), getChild()]);
  return (
    <>
      <ul className="divide-y divide-hairline border-y border-hairline">
        <li>
          <Link href="/onboarding" className={`${row} group`}>
            <span>
              <span className="block">{child ? `${cap(pronounsFor(child.pronouns).their)} details` : "Child profile"}</span>
              <span className="text-label text-muted-foreground">Birthday, birth measurements, doctor</span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        </li>
        <li>
          <Link href="/emergency" className={`${row} group`}>
            <span>
              <span className="block">Emergency card</span>
              <span className="text-label text-muted-foreground">Allergies, medicines, doctor, phone numbers</span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        </li>
        <li>
          <Link href="/settings/notifications" className={`${row} group`}>
            <span>
              <span className="block">Notifications</span>
              <span className="text-label text-muted-foreground">Push on this phone, quiet hours, reminders</span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
          </Link>
        </li>
        <li className={row}>
          <span>Appearance</span>
          <Appearance />
        </li>
        <Vibration className={row} />
        <li className={row}>
          <span>Units</span>
          <UnitsToggle units={pref?.unitSystem ?? "METRIC"} id="settings-units" />
        </li>
        <li>
          <PinSettings enabled={pref?.pinEnabled ?? false} lockAfterMinutes={pref?.lockAfterMinutes ?? null} />
        </li>
      </ul>

      <div className="mt-12 flex items-center justify-between gap-4 text-sm">
        <p className="min-w-0 text-muted-foreground">
          <span className="text-foreground">{PARENT_LABEL[viewer.role]}</span>
          <span className="mx-2 text-border">/</span>
          <span className="truncate">{viewer.email}</span>
        </p>
        <form action={signOutEverywhere}>
          <button type="submit" className="shrink-0 text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}

export default function SettingsPage() {
  return (
    <div className="max-w-xl">
      <header className="flex h-14 items-center lg:hidden">
        <Link
          href="/"
          className="-ml-2 flex items-center gap-1 min-h-11 rounded-full pr-3 pl-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-5" strokeWidth={1.5} />
          Home
        </Link>
      </header>
      <h1 className="mt-4 mb-8 text-headline sm:text-display lg:mt-0">Settings</h1>
      <Suspense fallback={<Skeleton className="h-64 rounded-lg" />}>
        <Content />
      </Suspense>
    </div>
  );
}
