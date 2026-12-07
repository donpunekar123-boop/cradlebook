# Cradlebook architecture

Cradlebook is a private, self-hosted PWA for a child's parents. Everything is behind Google sign-in + a two-parent allowlist;
the only public route is `/login`.

## Stack (pinned)

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack, Cache Components on) · React 19.3 · TypeScript |
| Styling | Tailwind CSS 4 · shadcn/ui (radix-nova) · Magic UI (BentoGrid, BlurFade, NumberTicker, Confetti, BorderBeam) |
| Motion | `motion` 15 (`motion/react`) |
| Charts | Recharts 3 |
| Data | PostgreSQL 17 · Prisma 7.10 (`prisma-client` generator + `@prisma/adapter-pg`) |
| Auth | Auth.js v5 (`next-auth@beta`) · Google OAuth · `ALLOWED_EMAILS` allowlist |
| Validation | zod 4 |

> Next 16 renamed `middleware.ts` → **`proxy.ts`**. Prisma 7 moved the datasource URL into
> **`prisma.config.ts`**. `prisma@latest` currently resolves to an 8.0 RC, so both Prisma
> packages are pinned to 7.10.1.

## Folder structure

```
cradlebook/
├─ prisma/
│  ├─ schema.prisma            # data model (see below)
│  └─ migrations/
├─ prisma.config.ts
├─ docker-compose.yml          # local Postgres, bound to 127.0.0.1
├─ storage/                    # PRIVATE media (gitignored, outside /public)
├─ public/                     # icons, service worker, offline page          (step 7)
└─ src/
   ├─ proxy.ts                 # session + allowlist gate on every route      (step 2)
   ├─ auth.ts                  # Auth.js config, signIn allowlist callback    (step 2)
   ├─ app/
   │  ├─ login/                # the ONLY public page
   │  ├─ lock/                 # 4-digit PIN app-lock screen                  (step 2/3)
   │  ├─ onboarding/           # child profile setup                          (step 3)
   │  ├─ (app)/                # authenticated shell: sidebar / bottom nav
   │  │  ├─ page.tsx           # Home: portrait, age, last feed / growth / health / vaccines / milestones
   │  │  ├─ feeding/           # Milk · Solids · Guide · Tips, server actions
   │  │  ├─ growth/
   │  │  ├─ photos/            # gallery, lightbox, Picker import actions       (step 6)
   │  │  ├─ vaccines/          # dose timeline + record/skip actions
   │  │  ├─ health/            # timeline, filters, files, entry sheet
   │  │  ├─ emergency/         # printable card + editor (allergies, phones)
   │  │  └─ settings/
   │  └─ api/
   │     ├─ auth/[...nextauth]/
   │     ├─ media/[id]/        # authenticated streaming of private files    (step 5)
   │     └─ feeding/           # JSON CRUD: milk, solids, readiness
   ├─ components/
   │  ├─ ui/                   # shadcn primitives (owned, editable)
   │  ├─ shell/                # nav, FAB, page transitions
   │  ├─ dashboard/ growth/ vaccines/ health/ photos/ units/
   │  └─ providers/
   ├─ data/
   │  ├─ who/                  # WHO girls' and boys' LMS tables (weight/length/head)  (step 4)
   │  ├─ vaccine-schedules/    # who.json · iap.json · cdc.json — editable   (step 4)
   │  ├─ feeding-guide.ts      # stages, foods, avoid list, readiness; every entry sourced
   │  └─ parenting-tips.ts     # tips; every card sourced (WHO/AAP/CDC/IAP)
   ├─ lib/
   │  ├─ db.ts                 # Prisma singleton (pg adapter)
   │  ├─ age.ts                # exact age maths
   │  ├─ units.ts              # metric ⇄ imperial                           (step 4)
   │  ├─ who-percentiles.ts    # LMS → z-score → percentile                  (step 4)
   │  ├─ storage.ts            # private local-disk storage, random keys
   │  ├─ uploads.ts            # type sniffing, EXIF stripping, thumbnails, savePhoto
   │  ├─ keep-values.ts        # submit helper so forms keep input on errors
   │  ├─ feeding.ts            # feeding service shared by actions and /api/feeding
   │  ├─ api.ts                # JSON route helpers: session, same-origin writes, zod bodies
   │  └─ google-photos.ts      # Picker API client, token refresh            (step 6)
   ├─ hooks/
   └─ generated/prisma/        # generated client (gitignored)
```

## Data model (summary)

`prisma/schema.prisma` is the source of truth.

- **Auth.js**: `User`, `Account` (holds the Google refresh token used by the Photos Picker),
  `Session`, `VerificationToken`. Session strategy is JWT so `proxy.ts` can gate cheaply.
- **UserPreference**: unit system (metric/imperial), PIN lock (scrypt hash only), auto-lock.
- **ChildProfile**: name, DOB (+optional time), sex (selects WHO curves), blood group, birth
  measurements, emergency card fields (pediatrician, clinic, insurance, ID), chosen schedule.
- **Allergy**: allergen, reaction, severity — surfaced on the emergency card.
- **GrowthRecord**: date + any of weight (kg) / length-height (cm) / head (cm). Metric only in DB.
- **VaccineRecord**: one row per dose, materialised from the schedule JSON with
  `dueDate = DOB + recommendedAgeDays`. Status stored as UPCOMING / COMPLETED / SKIPPED;
  **OVERDUE is derived** at read time so it never goes stale. Lot number, clinic, reactions,
  attachments (photo of the card).
- **HealthLog**: typed events (visit, symptom, temperature, medication, allergy reaction, note)
  in one timeline table, with type-specific nullable columns and attachments.
- **MediaItem**: every private file (Google Photos import or upload). Stores a storage key,
  never a URL; `googleMediaId` is unique to de-duplicate re-imports. Linked to milestones,
  health logs and vaccine doses.
- **Milestone**: titled, categorised, dated, with photos.
- `HealthLog`, `Milestone` and `MediaItem` carry an optional `authorId`, shown as a muted
  "Mom" / "Dad" via the role in `ALLOWED_EMAILS`.
- **PhotoPickerSession**: tracks a Google Photos Picker session through PENDING → IMPORTING → DONE.
- **MilkFeed**: nursing (side, minutes) or bottle (breast milk, formula, mixed; volume in ml).
- **SolidMeal**: food, group, preparation, amount offered/eaten, enjoyment, allergen tag,
  reaction. `isFirstTime` is maintained by the server: the earliest log of a food (case-insensitive).
- **ReadinessCheck**: one row per readiness sign for solids (CDC list), ticked with a date.
- Feeding rows carry `loggedBy` (`MOM` / `DAD`), set from the signed-in parent's role, never the client.

## Speed

- Pages ask the database as few times in a row as possible: the viewer check
  and the child lookup run together (`Promise.all([requireViewer(), getChild()])`),
  and `getViewer`, `getChild` and `preferenceOf` are memoised per render with
  React `cache`, so the layout and the page share one lookup.
- The browser keeps a visited tab for 30 seconds (`staleTimes.dynamic` in
  `next.config.ts`), so switching back is instant. Every save revalidates the
  layout, so your own changes show at once; the other parent's can take up to
  30 seconds to appear without a reload.
- `useNow()` returns time rounded to a minute unless asked for seconds, so a
  list of feed times is not re-rendered every second.
- `/api/media/[id]` runs its session, child and file lookups together, then
  answers `304` when the browser already has the file.

## Privacy rules

Three independent gates, so one mistake can't expose anything:

1. **Sign-in** (`src/auth.config.ts`): Google must report a verified email that is in
   `ALLOWED_EMAILS` (case-insensitive). Otherwise no user or account row is ever created.
   The format is `mother:<email>,father:<email>`: at most one of each, nothing else.
   Empty or malformed values let nobody in (`npx tsx scripts/check-allowlist.mts` tests this).
2. **Every request** (`src/proxy.ts`): the allowlist is re-checked from the session, so
   removing an email locks that person out immediately. Pages redirect to `/login`;
   `/api/*` returns `401` (or `423` while PIN-locked). Only `/login` and `/api/auth/*` are public.
3. **Every page, route handler and server action** (`requireViewer()` / `getViewer()` in
   `src/lib/session.ts`): allowlist and PIN lock re-checked against the database. Server
   actions can be POSTed to any page URL, so the proxy alone is not enough.
3. Media is stored outside `public/` and streamed only by `/api/media/[id]` after auth,
   with `Cache-Control: private, no-store`.
4. Site-wide `noindex, nofollow` and `Referrer-Policy: no-referrer`.
5. Optional PIN lock for shared devices: scrypt-hashed, 5 wrong tries → 5 min pause
   (doubling each time), unlock held in a signed, httpOnly, browser-session cookie with an
   optional inactivity timeout. A forgotten PIN can only be cleared on the server
   (`npm run pin:reset -- <email>`); signing out and back in does not skip it.
6. Security headers on every response: `X-Frame-Options: DENY`, `nosniff`, `no-referrer`,
   `X-Robots-Tag: noindex`.

## Growth standards and vaccine schedules

- `src/data/who/{girls,boys}-*.json` hold WHO's expanded (daily) LMS tables,
  birth to 1856 days, converted from WHO's official `*-{girls,boys}-zscore-expanded-tables.xlsx`.
  The child's `sex` (set in the profile) selects which standard is used.
  Weight is weight-for-age, length is length-for-age to 2 years and height-for-age
  after, head is head-circumference-for-age. `npm run test:who` checks the maths
  against WHO's published SD columns.
- `src/data/vaccine-schedules/*.json` are plain, editable lists of doses with the age
  given as `0d`, `6w`, `9m`, `4y` or `9y6m`. Due dates are calendar dates from the
  date of birth. Saving the profile (or "Set it up" on the Vaccines page) runs
  `syncVaccineSchedule`, which adds missing doses and re-dates open ones but never
  touches doses recorded as given or skipped. `npm run test:vaccines` validates the
  files and the date arithmetic.
- Dose states are derived at read time: *due* from two weeks before to a month after
  the date, *overdue* after that.

## Private files

- Uploads (prescriptions, lab reports, vaccine cards) arrive through server
  actions, at most 5 files of 10 MB each. The type is read from the file's bytes
  (JPEG, PNG, WebP, HEIC, PDF); the name and browser-reported type are ignored,
  and anything else is refused before an entry is saved.
- Photos are re-encoded with `sharp`: EXIF orientation is applied and all
  metadata (GPS location, device) is dropped. A 480 px WebP thumbnail is kept
  beside the original. HEIC is stored as-is (no thumbnail).
- Files live under `UPLOAD_DIR` (default `./storage`, outside `public/`,
  gitignored) as `ab/<32 hex>.<ext>`, written `0600` in `0700` folders. Keys
  are random; nothing user-supplied reaches a path, and keys are validated
  against a strict pattern before any file access.
- `GET /api/media/[id]` is the only way out. It re-checks the session, the
  allowlist and the PIN lock on every request and serves only the child's media, with
  `Cache-Control: private, no-cache` plus an ETag (so a cached copy is reused
  only after the checks pass), `nosniff`, and a sandboxing CSP for images.
- Deleting a health entry deletes the files attached only to it.

## Google Photos import (step 6)

The [Photos Picker API](https://developers.google.com/photos/picker) is the only
way the app sees Google Photos, and it only ever sees what a parent picks.

1. **Start** (`startPicker`): the server refreshes the parent's Google access token
   from the stored refresh token if needed, creates a picker session and records
   it in `PhotoPickerSession`. The browser gets the picker URL (checked to be a
   Google host) and a session id, never a token. The tab is opened during the tap
   so popup blockers allow it; `/autoclose` makes Google close it after Done.
2. **Wait** (`pollPicker`): the page asks the server at Google's suggested
   interval whether picking has finished.
3. **Import** (`importPicked`): the session row moves PENDING → IMPORTING in one
   update, so a double tap can't import twice. Picked photos are listed, ones
   already imported (`MediaItem.googleMediaId`) are skipped, and the rest are
   downloaded three at a time from `*.googleusercontent.com` only, capped at
   4096px and 40 MB. Each goes through `savePhoto`: re-encoded (EXIF and GPS
   dropped), 480px WebP thumbnail, 16px blur placeholder, `takenAt` from Google's
   `createTime`. Videos are skipped for now. The session is then deleted at Google.

Photos added from the device take the same `savePhoto` path, with `takenAt` read
from EXIF before it is stripped. The gallery shows `kind = PHOTO` media that is not
attached to a health entry or vaccine dose, newest first, grouped by month. The
home portrait is the chosen photo (`ChildProfile.avatarMediaId`), else the latest
favourite, else the latest photo.

For local end-to-end tests, `GOOGLE_PICKER_API_TEST` and `GOOGLE_TOKEN_URL_TEST`
point the client at a mock server. They are ignored unless they are
`http://localhost` URLs, so they can never redirect tokens elsewhere. Leave them
unset in production.

## Installable app and deployment (step 7)

- `src/app/manifest.ts`, icons in `public/icons/` and `src/app/{icon,apple-icon}.png`,
  `public/sw.js` and `public/offline.html` are the only files served without a
  session (see the matcher in `src/proxy.ts`); none holds private data.
- The service worker caches only `/_next/static/*` (public, content-hashed) and the
  offline page. Navigations always go to the network; media, API and RSC requests
  are never intercepted. It is registered only in production builds.
- Photos get three stored renditions: the re-encoded original (download), a
  1600px WebP (`?view=1`, viewer and home portrait) and a 480px WebP thumbnail.
- `output: "standalone"` feeds the Docker image (`Dockerfile`, `runner` stage:
  non-root `node`, uploads on a volume at `/data/uploads`). `compose.prod.yml`
  adds Postgres, a one-shot `migrate` service and Caddy. Production headers add
  HSTS. `deploy/backup.sh` and `deploy/restore.sh` handle the database and
  uploads together. Full guide: `docs/DEPLOY.md`.

## Feeding

`/feeding` has four tabs (`?tab=milk|solids|guide|tips`). Milk and solids are written
through server actions in `app/(app)/feeding/actions.ts`; the same service
(`lib/feeding.ts`) backs the JSON API:

| Route | Methods |
| --- | --- |
| `/api/feeding/milk` | `GET` (`?from`, `?to`, `?take`), `POST` |
| `/api/feeding/milk/[id]` | `PATCH`, `DELETE` |
| `/api/feeding/solids` | `GET`, `POST` |
| `/api/feeding/solids/[id]` | `PATCH`, `DELETE` |
| `/api/feeding/readiness` | `GET`, `PUT` `{ sign, checked }` |

Every request re-checks the session, allowlist and PIN (`getViewer`). Writes must come
from the app's own origin (403 otherwise). Bodies are JSON validated with zod
(`lib/validation/feeding.ts`); timestamps are ISO instants with an offset. "Today"
and the 7-day chart are computed in the browser's time zone.

A running nursing timer is kept in the phone's `localStorage` (start time and seconds
per side only) so it survives the screen locking; it becomes a `MilkFeed` on **Done**.

**Guidance content.** `src/data/feeding-guide.ts` and `src/data/parenting-tips.ts` hold
every guide section, rule and tip with a `source` and `sourceUrl`, shown as a link on
each card. Only WHO, AAP (HealthyChildren.org), CDC and IAP are cited. Change a fact
only when its cited page changes, and keep the citation accurate.

The milk panel and the Home card draw today's bottle total as a liquid level
(`components/feeding/milk-bottle.tsx`). "Full" is the average bottle volume on the
earlier days loaded, or 960 ml (the AAP daily ceiling) with no history. The first
foods board (`data/food-board.ts`) maps a logged first taste to a 3D food tile by the
earliest matching word in its name; foods with no tile still count toward 100.

## Keepsakes

`/keepsakes` has three tabs (`?tab=teeth|voices|letters`), backed by
`lib/keepsakes.ts`, server actions in `app/(app)/keepsakes/actions.ts`, and:

| Route | Methods |
| --- | --- |
| `/api/keepsakes/teeth` | `GET`, `PUT` `{ toothCode, status, eruptedDate?, symptoms?, remedyNotes? }` |
| `/api/keepsakes/audio` | `GET`, `POST` (multipart: `file`, `title`, `category`, `recordedAt`, `durationSeconds`, `notes?`) |
| `/api/keepsakes/audio/[id]` | `PATCH`, `DELETE` |
| `/api/keepsakes/letters` | `GET`, `POST` |
| `/api/keepsakes/letters/[id]` | `GET` (reads a sealed letter: "peek"), `PUT`, `DELETE` |
| `/api/media/audio/[id]` | `GET` stream, supports `Range` (206) for Safari |

Models: `ToothRecord` (one row per tooth code, upserted), `AudioKeepsake` (the file
lives in `UPLOAD_DIR`; type is sniffed from its bytes: WebM, MP4/M4A, Ogg, MP3, WAV;
25 MB cap), `TimeCapsuleLetter` (`isSealed` + `unlockDate`; while locked, list
responses omit `body`, and only the author may edit or delete). `loggedBy` and
`author` are set on the server from the signed-in parent.

**Teething data.** `src/data/teeth.ts` holds the 20 primary teeth with eruption
windows from the ADA chart and teething care from AAP (HealthyChildren.org), each
cited in the UI.

**Recording.** `MediaRecorder` picks `audio/webm;codecs=opus`, then WebM, MP4
(Safari) or Ogg. The `Permissions-Policy` header allows `microphone=(self)`.

**3D assets.** Fluent Emoji 3D PNGs are fetched once from
`microsoft/fluentui-emoji` and converted to 160 px WebP by
`scripts/vendor-3d-assets.mts`; the files are committed with their MIT licence in
`public/assets/3d/`.

## Making it yours

- **Name.** `NEXT_PUBLIC_APP_NAME` (plus the optional `_NATIVE`, `_NATIVE_LANG` and
  `_MEANING`) is read by `src/lib/brand.ts` and inlined at build time; Docker passes
  them as build arguments. `npm run icons` redraws the app icons with the name's initial.
- **Pronouns.** `ChildProfile.pronouns` (`SHE`, `HE`, `THEY`) is chosen in the profile.
  Copy about the child is written with `lib/pronouns.ts` (`pro.their`, `cap(pro.they)`,
  ...): server components call `pronounsFor(child.pronouns)`, client components use
  `usePronouns()` under the page's `<PronounsProvider>`. General health guidance in
  `src/data` is written neutrally ("your baby") instead.
- **Sex** selects the WHO girls' or boys' growth standard only.
## Play

| Route | Methods |
| --- | --- |
| `/api/play/sessions` | `GET`, `POST` `{ activityId, enjoyment, whatLitHerUp?, everydayCue?, playedAt? }` |
| `/api/play/sessions/[id]` | `DELETE` |
| `/api/play/milestones` | `GET`, `PUT` `{ milestoneCode, status, observedDate?, linkedPhotoId?, linkedAudioId?, notes? }` |
| `/api/play/toys` | `GET`, `POST` |
| `/api/play/toys/[id]` | `PATCH`, `DELETE` |
| `/api/play/toys/rotate` | `POST` `{ out: id[], in: id[] }` (one transaction) |

Models: `PlaySessionLog`, `MilestoneProgress` (one row per milestone code,
upserted; optional photo or voice keepsake), `ToyItem` (`ON_SHELF` / `IN_STORAGE`,
`lastRotatedAt` set on every move).

**Data.** `src/data/play-activities.ts` (46 five-minute ideas by age bracket),
`src/data/milestones.ts` (CDC 2022 checklist items at 2 to 18 months, plus
Pathways sensory items), `src/data/dev-transitions.ts` and `src/data/dev-sources.ts`
(every source URL). Today's three ideas come from a hash of the local date, so
both phones see the same cards; ideas played in the three days before today sort
last, and one idea per area is chosen first.

## Notifications and reminders

| Route | Methods |
| --- | --- |
| `/api/notifications` | `GET` `{ unread, items, upcoming }`, `PATCH` mark all read |
| `/api/notifications/[id]` | `PATCH` `{ action: read \| done \| snooze, minutes? }` |
| `/api/notifications/subscribe` | `POST` push subscription, `DELETE` `{ endpoint }` |
| `/api/notifications/test` | `POST` (503 when VAPID keys are missing) |
| `/api/notifications/preferences` | `GET`, `PUT` |
| `/api/reminders` | `GET` (creates built-ins on first read), `POST` |
| `/api/reminders/[id]` | `PATCH`, `DELETE` (custom only) |
| `/api/reminders/[id]/occurrence` | `PATCH` `{ action: done \| snooze }` for today's slot |
| `/api/cron/notifications` | `GET`, `POST` with `Authorization: Bearer $CRON_SECRET` |

Models: `PushSubscription` (per device, keyed by endpoint; removed when the push
service answers 404 or 410), `Reminder` (`systemKey` marks the six built-ins;
`nextTriggerAt` is the next slot in UTC), `NotificationPreference` (per parent:
push on or off, quiet hours, vaccine lead days, time zone), `InAppNotification`
(the bell; `dedupeKey` is unique so a repeated dispatch never writes twice).

**Dispatcher.** `/api/cron/notifications` is outside the sign-in check in
`src/proxy.ts` and compares the bearer token in constant time. Each run: creates
missing built-ins; checks the milk-feed gap (one alert per gap, held until quiet
hours end); claims each due reminder with a conditional update on
`nextTriggerAt`, so overlapping runs cannot both send it; skips slots more than
23 hours stale; writes vaccine alerts per parent from their lead days; and
re-delivers snoozed notifications. In-app notifications are always written;
push goes only to parents who turned it on and are outside their quiet hours.
Time zone maths uses `Intl` only (`src/lib/zoned-time.ts`), checked by
`npm run test:reminders`.

**Service worker.** `public/sw.js` shows the push and, on tap, focuses an open
window and navigates it to the notification's same-origin path.
