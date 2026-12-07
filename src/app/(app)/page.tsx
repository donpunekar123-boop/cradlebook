import { PronounsProvider } from "@/components/profile/pronouns-context";
import { format } from "date-fns";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { NameMeaning, Wordmark } from "@/components/brand/name-meaning";
import { AddLink } from "@/components/dashboard/add-link";
import { LocalTime } from "@/components/dashboard/local-time";
import { LastFeed } from "@/components/feeding/last-feed";
import { NightMoon } from "@/components/visual/moonlight-starfield";
import { Sparkline } from "@/components/dashboard/sparkline";
import { AgeHero } from "@/components/home/age-hero";
import { Portrait } from "@/components/home/portrait";
import { Reveal } from "@/components/motion/reveal";
import { HealthTitle } from "@/components/health/health-title";
import { ParentMark } from "@/components/parents/parent-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { ageAt, formatDay } from "@/lib/format";
import { getUnits } from "@/lib/prefs";
import { formatLength, formatWeight, formatWeightDelta } from "@/lib/units";
import { doseState, utcToday } from "@/lib/vaccines";
import { percentileLabel, zScore } from "@/lib/who";
import { homeMilkFeeds } from "@/lib/feeding";
import { getDashboard } from "@/lib/queries/dashboard";
import { getChild, requireViewer } from "@/lib/session";
import { bloodGroupLabel } from "@/lib/validation/child";
import { cap, pronounsFor } from "@/lib/pronouns";
import { BRAND } from "@/lib/brand";
import { RollingText } from "@/components/motion/rolling";
import { TodayGlass } from "@/components/home/today-glass";
import { AddButton } from "@/components/shell/quick-add";
import { BellButton } from "@/components/notifications/notification-center";
import { HomePlay } from "@/components/play/home-play";
import { listPlaySessions, recentlyPlayedIds } from "@/lib/play";

function Section({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: ReactNode;
}) {
  return (
    <Reveal as="section" className="min-w-0 border-t border-hairline pt-6">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="font-serif text-title">{title}</h2>
        {href && (
          <Link
            href={href}
            className="tap relative text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            See all
          </Link>
        )}
      </div>
      {children}
    </Reveal>
  );
}

async function Home() {
  const [viewer, child] = await Promise.all([requireViewer(), getChild()]);
  if (!child) redirect("/onboarding");
  const pro = pronounsFor(child.pronouns);

  const dob = child.dateOfBirth.toISOString().slice(0, 10);
  const name = child.nickname || child.name;
  const [{ growth, health, milestones, openDoses, portrait }, units, feedRows, playRows, recentPlay] = await Promise.all([
    getDashboard(child.id, child.avatarMediaId),
    getUnits(viewer.id),
    homeMilkFeeds(child.id),
    listPlaySessions(child.id, 12),
    recentlyPlayedIds(child.id),
  ]);
  const playSessions = playRows.map((s) => ({
    id: s.id,
    activityId: s.activityId,
    at: s.playedAt.toISOString(),
    enjoyment: s.enjoyment,
    whatLitHerUp: s.whatLitHerUp,
    everydayCue: s.everydayCue,
    by: s.loggedBy === "MOM" ? ("Mom" as const) : ("Dad" as const),
  }));
  const me = viewer.role === "mother" ? ("Mom" as const) : ("Dad" as const);
  const feeds = feedRows.map((f) => ({
    id: f.id,
    at: f.timestamp.toISOString(),
    type: f.type,
    amountMl: f.amountMl,
    minutes: f.durationMinutes,
    by: f.loggedBy === "MOM" ? ("Mom" as const) : ("Dad" as const),
    notes: null,
  }));

  const facts = [
    child.birthWeightKg && {
      term: "Birth weight",
      value: formatWeight(Number(child.birthWeightKg), units),
    },
    child.birthLengthCm && {
      term: "Length",
      value: formatLength(Number(child.birthLengthCm), units),
    },
    child.birthHeadCm && {
      term: "Head",
      value: formatLength(Number(child.birthHeadCm), units),
    },
    child.bloodGroup !== "UNKNOWN" && {
      term: "Blood group",
      value: bloodGroupLabel(child.bloodGroup),
    },
  ].filter(Boolean) as { term: string; value: string }[];

  // Weight series starts at birth so even one measurement has a trend.
  const weights = [
    ...(child.birthWeightKg
      ? [{ at: child.dateOfBirth, kg: Number(child.birthWeightKg) }]
      : []),
    ...growth
      .filter((g) => g.weightKg != null)
      .map((g) => ({ at: g.measuredAt, kg: Number(g.weightKg) })),
  ];
  const latestWeighed = growth.findLast((g) => g.weightKg != null);
  const latest = weights.at(-1);
  const previous = weights.at(-2);
  const latestRecord = growth.at(-1);
  const today = utcToday();
  const overdue = openDoses.filter(
    (d) => doseState("UPCOMING", d.dueDate, today) === "overdue",
  );
  const nextDue = openDoses.find(
    (d) => doseState("UPCOMING", d.dueDate, today) !== "overdue",
  );
  const nextVisit = nextDue
    ? openDoses.filter((d) => d.dueDate.getTime() === nextDue.dueDate.getTime())
    : [];
  const latestZ = latest
    ? zScore(
        child.sex,
        "weight",
        Math.round(
          (latest.at.getTime() - child.dateOfBirth.getTime()) / 86_400_000,
        ),
        latest.kg,
      )
    : null;

  return (
    <>
      <section className="relative isolate grid items-end gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Twilight wash: a soft, low-opacity glow behind the hero only. */}
        <div aria-hidden className="twilight pointer-events-none absolute -inset-x-4 top-[40%] -bottom-12 -z-10 sm:-inset-x-8 lg:-top-6 print:hidden" />
        <Reveal className="lg:col-span-7">
          <Portrait
            src={portrait ? `/api/media/${portrait.id}?view=1` : null}
            ratio={portrait?.width && portrait.height ? portrait.width / portrait.height : null}
            alt={`Photo of ${name}`}
            name={name}
            overlay={<TodayGlass feeds={feeds} />}
          />
        </Reveal>
        <Reveal delay={0.12} className="relative -mt-10 lg:col-span-5 lg:mt-0 lg:pb-2">
          <AgeHero
            dob={dob}
            name={name}
            born={`Born ${format(new Date(`${dob}T12:00:00`), "d MMMM yyyy")}${child.timeOfBirth ? `, ${child.timeOfBirth}` : ""}`}
          />
        </Reveal>
      </section>

      {facts.length > 0 && (
        <Reveal as="section" className="mt-12 border-t border-hairline pt-6">
          <h2 className="sr-only">At birth</h2>
          <dl className="grid grid-cols-2 gap-y-6 sm:flex sm:divide-x sm:divide-hairline">
            {facts.map((f) => (
              <div key={f.term} className="sm:px-8 sm:first:pl-0">
                <dt className="text-label text-muted-foreground">{f.term}</dt>
                <dd className="mt-1 font-serif text-title tabular-nums">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      )}

      <div className="mt-16 grid gap-14 lg:grid-cols-2 lg:gap-x-16">
        <Section title="Last feed" href="/feeding">
          <LastFeed feeds={feeds} />
        </Section>

        <Section title="Today’s 5-min play" href="/play">
          <PronounsProvider value={child.pronouns}>
            <HomePlay dob={dob} recent={recentPlay} sessions={playSessions} me={me} />
          </PronounsProvider>
        </Section>

        <Section title="Growth" href={latestRecord ? "/growth" : undefined}>
          {latestWeighed && latest ? (
            <div className="grid gap-1">
              <div className="flex items-end justify-between gap-6">
                <p className="font-serif text-headline tabular-nums">
                  <RollingText text={formatWeight(latest.kg, units)} />
                </p>
                <div className="w-32 sm:w-40">
                  <Sparkline
                    points={weights.map((w) => ({
                      t: w.at.getTime(),
                      v: w.kg,
                    }))}
                    label={`Weight from ${formatWeight(weights[0].kg, units)} to ${formatWeight(latest.kg, units)}`}
                  />
                </div>
              </div>
              <p className="text-label text-muted-foreground tabular-nums">
                {previous && (
                  <>
                    <span className="text-foreground">
                      {formatWeightDelta(latest.kg - previous.kg, units)}
                    </span>{" "}
                    since{" "}
                    {previous.at.getTime() === child.dateOfBirth.getTime()
                      ? "birth"
                      : formatDay(previous.at, {
                          day: "numeric",
                          month: "short",
                        })}
                    {" · "}
                  </>
                )}
                {latestZ != null && (
                  <>
                    <span className="text-foreground">
                      {percentileLabel(latestZ)}
                    </span>{" "}
                    percentile{" · "}
                  </>
                )}
                {formatDay(latest.at, { day: "numeric", month: "short" })}
              </p>
              {(latestRecord?.heightCm || latestRecord?.headCm) && (
                <dl className="mt-4 flex gap-8 border-t border-hairline pt-4 text-sm">
                  {latestRecord.heightCm && (
                    <div>
                      <dt className="text-label text-muted-foreground">
                        Length
                      </dt>
                      <dd className="tabular-nums">
                        {formatLength(Number(latestRecord.heightCm), units)}
                      </dd>
                    </div>
                  )}
                  {latestRecord.headCm && (
                    <div>
                      <dt className="text-label text-muted-foreground">Head</dt>
                      <dd className="tabular-nums">
                        {formatLength(Number(latestRecord.headCm), units)}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No measurements since birth.{" "}
              <AddLink kind="measurement">Add one</AddLink>
            </p>
          )}
        </Section>

        <Section title="Health" href={health.length ? "/health" : undefined}>
          {health.length ? (
            <ul className="divide-y divide-hairline">
              {health.map((h) => (
                <li key={h.id} className="py-3 first:pt-0">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="min-w-0 truncate">
                      <HealthTitle
                        title={h.title}
                        temperatureC={h.temperatureC}
                      />
                    </p>
                    <ParentMark email={h.author?.email} className="shrink-0" />
                  </div>
                  <LocalTime
                    iso={h.occurredAt.toISOString()}
                    className="text-label text-muted-foreground tabular-nums"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nothing logged. <AddLink kind="health">Add a note</AddLink>
            </p>
          )}
        </Section>

        {(openDoses.length > 0 || overdue.length > 0) && (
          <Section title="Vaccines" href="/vaccines">
            {nextVisit.length > 0 && (
              <>
                <p className="tabular-nums">
                  {formatDay(nextVisit[0].dueDate)}
                  <span className="ml-2 text-label text-muted-foreground">
                    at {ageAt(child.dateOfBirth, nextVisit[0].dueDate)}
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[...new Set(nextVisit.map((d) => d.vaccineName))].join(", ")}
                </p>
              </>
            )}
            {overdue.length > 0 && (
              <p className="mt-3 text-sm text-destructive tabular-nums">
                {overdue.length} {overdue.length === 1 ? "dose" : "doses"} not
                yet recorded from earlier visits
              </p>
            )}
          </Section>
        )}

        <Section title="Milestones">
          {milestones.length ? (
            <ul className="divide-y divide-hairline">
              {milestones.map((m) => (
                <li key={m.id} className="py-3 first:pt-0">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-serif text-lg">{m.title}</p>
                    <ParentMark email={m.author?.email} className="shrink-0" />
                  </div>
                  <p className="text-label text-muted-foreground tabular-nums">
                    {formatDay(m.achievedAt)}, at{" "}
                    {ageAt(child.dateOfBirth, m.achievedAt)}
                  </p>
                  {m.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                      {m.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              {cap(pro.their)} firsts will gather here.{" "}
              <AddLink kind="milestone">Add a milestone</AddLink>
            </p>
          )}
        </Section>
      </div>

      {BRAND.meaning && (
        <footer className="mt-24 border-t border-hairline pt-6">
          <NameMeaning />
        </footer>
      )}
    </>
  );
}

export default function HomePage() {
  return (
    <>
      <header className="flex h-14 items-center justify-between lg:hidden">
        <span className="flex items-center gap-2">
          <Wordmark className="text-2xl" />
          <NightMoon />
        </span>
        <div className="flex items-center gap-2">
          <BellButton />
          <AddButton />
        </div>
      </header>
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <Skeleton className="-mx-5 aspect-[4/5] rounded-none bg-surface-sunken sm:mx-0 sm:rounded-2xl lg:col-span-7" />
          </div>
        }
      >
        <Home />
      </Suspense>
    </>
  );
}
