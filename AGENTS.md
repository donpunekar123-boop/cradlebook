<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Interface rules for this project

Read `docs/DESIGN.md` before building or restyling any screen. In short:

- Parents only: no invites, sharing, members, roles or sign-up flows. Attribute with a muted "Mom"/"Dad" (`ParentMark`).
- A heading says what the section is. No eyebrow label above it, no `01 //` numbering, no subtitle that repeats it.
- Never describe what is already visible. No "Click the button below", "This chart shows".
- Badges and status colours render from real state, or they are not there. No pulsing dots.
- No coloured stripe on one edge of a card. No icon in a tinted square or circle beside every item. No emoji in UI.
- Prefer hairlines, whitespace and tonal surfaces over bordered cards. Photos full-bleed on mobile.
- `tabular-nums` on every number (set on `body`). lucide icons at `strokeWidth={1.5}`.
- Palette is "Moonlight Keepsake" (navy and lavender). Use tokens, never hex in components. Inline links and small accents use `text-link`, not `text-primary`.
- Gradients: only the `twilight` radial wash (home hero, `/login`). No linear gradients on buttons, borders or text.
- Fonts: Fraunces (`font-serif`) for headings, the child's name and the age banner; Plus Jakarta Sans for everything else.
- Motion from `src/lib/motion.ts` only: no overshoot, no blur reveals, no count-up numbers, no `hover:scale`.
- Charts: title names the measure, faint dashed guides, direct labels instead of legends.
- No em dashes or exclamation marks in UI copy. Never invent numbers.
