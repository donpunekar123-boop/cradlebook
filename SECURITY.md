# Security policy

Cradlebook stores children's health records, photos and voices, so we take
security reports seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private reporting instead:
the repository's **Security** tab, then **Report a vulnerability**.

Include what you found, how to reproduce it, and the impact you expect. We aim to
reply within a week and will credit you in the fix unless you prefer otherwise.

## Scope

Of most interest: anything that lets someone outside `ALLOWED_EMAILS` sign in or
read media, data leaking to third parties or search engines, and app-lock bypasses.

## Supported versions

Only the latest release on `main` gets security fixes. Self-hosters should update
regularly; see [docs/DEPLOY.md](docs/DEPLOY.md).
