# Cradlebook

**A private, self-hosted baby tracker and keepsake journal for parents.**
Growth charts, vaccines, feeding, teething, health records, photos, voice recordings and
letters to open on their 18th birthday, in one calm app that installs on both parents'
phones and keeps your child's data on a server you control.

[![CI](https://github.com/donpunekar123-boop/cradlebook/actions/workflows/ci.yml/badge.svg)](https://github.com/donpunekar123-boop/cradlebook/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-lavender.svg)](LICENSE)

<p align="center">
  <img src="docs/screenshots/home.webp" width="200" alt="Home screen: the child's age in years, months and days">
  <img src="docs/screenshots/growth.webp" width="200" alt="Weight on the WHO boys' growth chart with percentile curves">
  <img src="docs/screenshots/first-foods.webp" width="200" alt="First foods board of 3D food stamps">
  <img src="docs/screenshots/teething.webp" width="200" alt="Teething map in dark mode">
</p>

<details>
<summary>More screenshots</summary>
<p align="center">
  <img src="docs/screenshots/feeding.webp" width="200" alt="Milk feeds with a nursing timer and daily totals">
  <img src="docs/screenshots/vaccines.webp" width="200" alt="Vaccination schedule with given and upcoming doses">
  <img src="docs/screenshots/letters.webp" width="200" alt="Time-capsule letters, one sealed until the 18th birthday">
  <img src="docs/screenshots/emergency.webp" width="200" alt="Emergency card with blood group, allergies and phone numbers">
</p>
<p align="center">
  <img src="docs/screenshots/desktop-home.webp" width="820" alt="Home screen on a desktop browser">
</p>
</details>

Cradlebook began as one family's private app for their daughter. It is shared so any
parent can run their own copy for a daughter or a son, under their child's name.

## Features

- **Growth charts** on the WHO Child Growth Standards (girls' or boys'), with a
  percentile for every weight, length and head measurement, birth to 5 years.
- **Vaccination schedule** (WHO, CDC or IAP India) laid out from the date of birth,
  with due and overdue doses, and files such as the vaccine card attached to each dose.
- **Feeding tracker:** bottle and nursing timer (left and right, survives the phone
  locking), daily totals, a 7-day chart, solid meals, allergens and a
  **100 first foods** board.
- **Teething map** of all 20 baby teeth with the ADA eruption window for each.
- **Health log:** temperatures, symptoms, doctor visits and medicines, with photos
  and PDFs of prescriptions and lab reports.
- **Emergency card** for a sitter or a hospital: blood group, allergies, current
  medicines, latest weight and phone numbers. Prints on one page.
- **Photos** from the phone or imported from Google Photos, with location data removed.
- **Keepsakes:** milestones, voice recordings of laughs and first words, and
  **time-capsule letters** sealed until a birthday you choose.
- **Evidence-based guidance:** feeding, teething and safety tips, each linked to its
  WHO, AAP, CDC, ADA or IAP source.
- **Made for two:** a quiet "Mom" or "Dad" on everything either parent logs,
  metric or imperial units per parent, light and dark mode, and an optional PIN lock.
- **Installable PWA** for iPhone and Android, with shortcuts to the emergency card.

## Private by design

- Only the parents' Google accounts can sign in. The list is checked on every request,
  and a malformed list locks everyone out instead of letting anyone in.
- Photos, files and recordings live on your own server, outside the public web root,
  and are served only to a signed-in parent.
- Nothing is indexed by search engines, shared, or kept on the phone.
- No analytics, no ads, no third-party trackers.

Read more in [architecture and privacy](docs/ARCHITECTURE.md).

## Make it yours

Set your child's name, or any name, in `.env` before you build:

```bash
NEXT_PUBLIC_APP_NAME="Noor"
NEXT_PUBLIC_APP_NAME_NATIVE="نور"                # optional, any script
NEXT_PUBLIC_APP_NAME_MEANING="Arabic for *light*" # optional
```

Then run `npm run icons` to draw the app icon with that initial. In the app, the
child's profile sets **sex** (selects the WHO girls' or boys' growth charts) and
**pronouns** (she, he or they), and every screen is worded to match.

## Get started

You need a Google account for each parent and about 30 minutes.

1. **Google sign-in** (one time): follow [Google credentials](#google-sign-in-credentials) below.
2. **Put it on a server** with Docker and automatic HTTPS: follow
   [docs/DEPLOY.md](docs/DEPLOY.md). A small VPS is plenty.
3. Open your domain, sign in, and add your child's profile.

To try it on your computer first, see [Run it locally](#run-it-locally).

### Google sign-in credentials

1. Open <https://console.cloud.google.com/> and create a project (for example "Cradlebook").
2. **APIs & Services → OAuth consent screen**: choose *External*, fill in the app name and
   your email. Under **Audience**, keep it in *Testing* and add each parent's Google
   account as a **test user**. Testing mode is right for a family app.
3. Under **Data access**, add the scope
   `https://www.googleapis.com/auth/photospicker.mediaitems.readonly` (used for photo import).
4. **APIs & Services → Library**: enable **Google Photos Picker API**.
5. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorized redirect URI (local): `http://localhost:3000/api/auth/callback/google`
   - Add your production URL's `/api/auth/callback/google` too when you deploy.
6. Copy the client ID and secret into `.env` as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

### Run it locally

Needs Node.js 22 and Docker (for Postgres).

```bash
cp .env.example .env    # fill in the Google values and ALLOWED_EMAILS
npx auth secret         # writes AUTH_SECRET for you
npm install
npm run db:up           # Postgres in Docker, bound to 127.0.0.1
npm run db:migrate
npm run dev             # http://localhost:3000
```

`ALLOWED_EMAILS` holds the parents, each tagged with a role:

```bash
ALLOWED_EMAILS="mother:mom@gmail.com,father:dad@gmail.com"
```

Nobody else can sign in. One parent is fine too. The role labels what each of you
writes as "Mom" or "Dad".

Want to look around without real data? On an empty database, add a made-up child:

```bash
npm run demo:seed -- mom@gmail.com dad@gmail.com
```

## Using it

- **Growth:** add measurements from the **+** button. Each parent picks kg/cm or
  lb/in under **Settings → Units**.
- **Vaccines** follow the schedule chosen in the profile. The schedules are plain JSON
  in `src/data/vaccine-schedules/`; edit them to match what your doctor uses.
- **Health and emergency card:** attach photos or PDFs to any entry. Fill in the card
  under **Emergency card → Edit**.
- **Photos:** **Photos → Import from Google Photos** opens Google's picker; chosen photos
  are copied into private storage. Videos are skipped for now.
- **Feeding:** tap a bottle size or start the nursing timer. **Log feed** on the home
  screen works from anywhere.
- **Keepsakes:** tap a tooth to mark it, record a voice note, or write and seal a letter.
- **App lock:** **Settings → App lock** sets a 4-digit PIN. Forgot it? Whoever runs the
  server can clear it with `npm run pin:reset -- you@example.com`.
- **Install:** Safari on iPhone: Share → **Add to Home Screen**. Chrome on Android:
  **Install app**.

**Back up the database and `UPLOAD_DIR` together.** On a server, `deploy/backup.sh`
does both, optionally encrypted; see [docs/DEPLOY.md](docs/DEPLOY.md).

## Health information

Growth standards, vaccine schedules and guidance come from WHO, AAP (HealthyChildren.org),
CDC, ADA and IAP, and each is cited in the app. They are general references, not medical
advice. Your pediatrician's advice comes first.

## Tech stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Prisma 7 with
PostgreSQL, Auth.js v5 (Google), Tailwind CSS 4, shadcn/ui, Motion and Recharts.
Self-hosted with Docker Compose and Caddy.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md)
and the [design rules](docs/DESIGN.md) first. Security issues: see [SECURITY.md](SECURITY.md).

```bash
npm run typecheck && npm run lint
npm run test:who         # WHO growth maths against WHO's published tables
npm run test:vaccines    # schedule files and due-date arithmetic
npm run test:allowlist   # the parent allowlist parser
```

## License

[MIT](LICENSE). The 3D illustrations are Microsoft's
[Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT); see
`public/assets/3d/LICENSE-fluentui-emoji.txt`. WHO growth tables are from the
[WHO Child Growth Standards](https://www.who.int/tools/child-growth-standards).
