# Deploying Cradlebook

One small server runs everything: Postgres, the app and [Caddy](https://caddyserver.com)
for automatic HTTPS, all from `compose.prod.yml`. Photos and files live on a Docker
volume on that server, never on a public bucket or CDN.

Hosting platforms without a persistent disk (Vercel, Netlify, most "serverless"
hosts) are **not** suitable: uploads would disappear on every deploy.

## What you need

- A small Linux server: a VPS (1 vCPU, 2 GB RAM is plenty) or a home server
  (Raspberry Pi 5, old laptop, NAS with Docker). Disk: 20 GB plus room for photos;
  imported photos are capped at 4096px, about 1 to 3 MB each.
- Docker Engine with the Compose plugin.
- A domain or subdomain (e.g. `baby.example.com`) with an `A`/`AAAA` record
  pointing at the server, and ports 80 and 443 open to it.

## 1. Google OAuth for your domain

In the Google Cloud project from the README (step 1):

1. **Credentials → your OAuth client → Authorized redirect URIs**: add
   `https://baby.example.com/api/auth/callback/google`.
2. **Audience**: keep the app in **Testing** with exactly the two parents as test
   users. Nobody else can even reach Google's consent screen for it.

> **Testing mode and photo import.** Google expires refresh tokens for apps in
> Testing after 7 days. Signing in to the app is unaffected (that session is
> the app's own, 30 days), but **Import from Google Photos** will ask you to sign
> out and back in when the Google grant is older than a week. Publishing the app
> to "In production" removes the limit but may require Google's app verification
> for the Photos scope. For a two-person app, signing in again now and then is the
> simpler trade.

## 2. Configure

```bash
git clone https://github.com/<you>/cradlebook.git && cd cradlebook
cp .env.example .env
chmod 600 .env
```

Fill in `.env`:

| Variable | Value |
| --- | --- |
| `DOMAIN` | `baby.example.com` |
| `AUTH_URL` | `https://baby.example.com` |
| `AUTH_SECRET` | `openssl rand -base64 33` |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24` |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | from Google Cloud |
| `ALLOWED_EMAILS` | `mother:mom@gmail.com,father:dad@gmail.com` |
| `NEXT_PUBLIC_APP_NAME` | Your app's name, e.g. your child's (optional native name and meaning: see `.env.example`) |

`DATABASE_URL` and `UPLOAD_DIR` are set by `compose.prod.yml`; values in `.env`
are ignored for those two. Never set `GOOGLE_PICKER_API_TEST` or
`GOOGLE_TOKEN_URL_TEST` in production.

## 3. Start

```bash
docker compose -f compose.prod.yml up -d --build
```

This builds the image, starts Postgres, runs `prisma migrate deploy` once, starts
the app when migrations succeed, and has Caddy fetch a certificate. Check:

```bash
docker compose -f compose.prod.yml ps
```

`migrate` should show `Exited (0)`, `app` should show `healthy`. Then open
`https://baby.example.com`, sign in as each parent, and set up your child's profile.

## 4. Install it on your phones

- **iPhone (Safari)**: Share → **Add to Home Screen**.
- **Android (Chrome)**: menu → **Install app**.

It opens full screen like an app. Long-press the icon for shortcuts to the
emergency card, vaccines and photos. Consider turning on **Settings → App lock**
on each phone.

The service worker never stores pages, photos or records on the device. Only the
app's public code, the icons and an offline notice are cached, so a lost phone
holds nothing of the child's beyond what is on screen.

## Updating

```bash
git pull
docker compose -f compose.prod.yml up -d --build
```

Migrations run automatically before the new version starts. If a migration
fails, the new app version is not started; `docker compose -f compose.prod.yml logs migrate`
shows why.

## Backups

Your child's records live in two places that must be backed up **together**: the database
and the uploads volume.

```bash
deploy/backup.sh
```

writes `backups/<timestamp>/db.dump` and `uploads.tar.gz` (mode 600; `backups/` is
gitignored). To encrypt them, install [`age`](https://github.com/FiloSottile/age),
create a key once with `age-keygen -o ~/cradlebook-backup-key.txt` (keep that file
somewhere safe and **off** the server), and run with its public key:

```bash
AGE_RECIPIENT=age1... deploy/backup.sh
```

Encrypted backups can then be copied anywhere (a cloud drive, a USB disk at a
grandparent's house). Run it nightly with cron:

```bash
crontab -e
```

```
15 3 * * * cd /home/you/cradlebook && AGE_RECIPIENT=age1... deploy/backup.sh >> backups/backup.log 2>&1
```

Old backups are not pruned automatically; delete or rotate them as you see fit.

### Restore

```bash
deploy/restore.sh backups/<timestamp>
```

It asks you to type `restore`, stops the app, replaces the database, swaps in the
backed-up files and starts the app again. The files it replaced stay on the
volume in a dated `.before-restore-…` folder until you remove them. Decrypt an
encrypted backup first:

```bash
age -d -i ~/cradlebook-backup-key.txt -o db.dump db.dump.age
```

```bash
age -d -i ~/cradlebook-backup-key.txt -o uploads.tar.gz uploads.tar.gz.age
```

Try a restore on a spare machine once, so you know it works before you need it.

## Maintenance

Clear a forgotten PIN (runs in the one-shot migrate image, which has the admin scripts):

```bash
docker compose -f compose.prod.yml run --rm migrate npm run pin:reset -- you@example.com
```

Logs (the app logs errors, never photo contents; Caddy keeps no access log):

```bash
docker compose -f compose.prod.yml logs -f app
```

## Hardening checklist

- Firewall: allow only 22 (SSH), 80 and 443. Postgres and the app are not
  published outside Docker's private network.
- SSH with keys only; turn on automatic security updates
  (`unattended-upgrades` on Debian/Ubuntu).
- `.env` is `chmod 600` and never committed (`.gitignore`, `.dockerignore`).
- Removing an email from `ALLOWED_EMAILS` and restarting (`up -d`) locks that
  account out immediately, even mid-session.
- Optional, for extra privacy: keep the server off the public internet and reach
  it only over [Tailscale](https://tailscale.com). Use `tailscale serve` for
  HTTPS on your `*.ts.net` name instead of Caddy, and set `AUTH_URL` and the
  Google redirect URI to that name.
