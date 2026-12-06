# Contributing to Cradlebook

Thank you for helping. Cradlebook holds some of the most private data a family has,
so changes are judged first on privacy, then on calm, then on features.

## Before you start

- For anything bigger than a small fix, open an issue first so we can agree on the approach.
- Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and the [design rules](docs/DESIGN.md).
  In short: colours come from tokens (never hex), icons are lucide at `strokeWidth={1.5}`,
  no OS emoji, and UI copy has no exclamation marks.
- Copy about the child goes through `lib/pronouns.ts`, never a hard-coded "she" or "he".
  General guidance is written neutrally ("your baby").
- Health content must cite a primary source (WHO, AAP, CDC, ADA, IAP or similar) and
  link to it. We do not add advice without one.

## Setting up

Follow [Run it locally](README.md#run-it-locally), then
`npm run demo:seed -- <mom email> <dad email>` for sample data.

## Before you open a pull request

```bash
npm run typecheck
npm run lint
npm run test:who
npm run test:vaccines
npm run test:allowlist
npm run build
```

- Keep pull requests focused, and include screenshots (light and dark) for UI changes.
- Never commit `.env`, real names, real photos or real health data, even in tests.
- Database changes need a Prisma migration (`npm run db:migrate -- --name <what>`)
  that keeps existing installs working.

By contributing you agree that your work is released under the [MIT License](LICENSE).
