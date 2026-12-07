# Cradlebook design rules

A keepsake for two parents, not a product. It should read like a printed photo
journal: paper, hairlines, photographs, a serif voice. These rules apply to every
screen, including the ones not built yet (growth, photos, vaccines, health, navigation).

References: the U1–U25 tell list in `felipebasurto/unslop-ui`, the audit → direction → passes
method of `heydamir/unslop`, `jnsahaj/tweakcn` for a complete token set, and
`ibelick/motion-primitives` (`InView`, `MorphingDialog`) for motion.

## Audience

Mother and father only. Never build invites, share links, public galleries, member
lists, roles or "sign up". Who wrote something is a muted "Mom" or "Dad"
(`<ParentMark email>`), never an avatar stack or a comment thread.

## Tokens (`src/app/globals.css`): "Moonlight Keepsake"

| Role | Light | Dark (midnight) |
| --- | --- | --- |
| Canvas `background` | `#F7F6FB` lavender-tinted off-white | `#0E1528` midnight navy |
| Cards `card` / `surface` | `#FFFFFF` | `#161F38` navy-slate |
| Tonal block `surface-sunken` | `#EFEDF7` | `#0A1020` |
| Hairlines `border` / `hairline` | `#E6E2F0` / `#EBE8F3` | `#26304D` / `#1F2843` |
| Ink `foreground` | `#141E38` ink navy | `#F4F2FA` pearl |
| Quiet `muted-foreground` | `#5B6079` (5.9:1) | `#A3A7C2` (7.6:1) |
| Buttons `primary` | `#141E38` with white text | `#C9BCE8` lavender with navy text |
| Inline actions `link` | `#5A4A9C` deep lavender (6.7:1) | `#C9BCE8` |
| Accents `lavender` / `lavender-soft` | `#C9BCE8` / `#EDE9F7` | `#C9BCE8` / `#262F52` |
| WHO band `chart-band` / curves `chart-curve` | `#EDE9F7` / `#A99BD6` | `#1D2647` / `#5D5A8C` |
| Healthy / done `sage` | `#5F8F78` | `#8FC2A6` |
| Soon `amber` | `#C08A2A` | `#E2B866` |

Colour is spent on one or two moments per screen (the child's age, the next vaccine), not on
chrome. Status colour is only ever driven by real state. In light mode the navy
primary is the same ink as body text, so inline links, the age accent and similar
small moments use `text-link`, never `text-primary`.

Gradients: only the `twilight` utility, two low-opacity radial glows (lavender, with
a navy glow in dark mode) behind the home hero and the sign-in screen, feathered on every side. No linear gradients on buttons,
borders or text, nothing neon. Exception: illustrations drawn in SVG (the teething
map, the milk bottle) may use radial and linear gradients inside the drawing for
3D shading, built only from tokens (`--pearl`, `--gum`, `--milk`, `--glass` ...).

Night: `MoonlightStarfield` lays 22 faint, slowly twinkling stars (`--star`) behind the
app in dark mode or between 20:00 and 05:30 local time, and the wordmark gains a small
3D crescent moon at night. Both are decorative and hidden from assistive technology.

## Type

- Fraunces (variable, `SOFT` 60, optical sizing on, weights 400–600) for display
  and section titles, the child's name, the age banner and milestone titles:
  `text-display`, `text-headline`, `text-title`.
- Plus Jakarta Sans (400–700) for everything functional: body, navigation, labels
  (`text-label`), charts and forms.
- Amiri for an Arabic-script name in `NEXT_PUBLIC_APP_NAME_NATIVE` (loaded only when shown; other scripts use system fonts).
- `tabular-nums` is set on `body`, so every weight, length, age, date, count and
  countdown lines up. Keep it on anything that sets its own `font-variant-numeric`.
- No uppercase tracked eyebrows. No `font-bold` display text; the serif carries emphasis through italics.

## Layout

- Hierarchy from whitespace, hairlines (`border-hairline`) and tonal shifts
  (`bg-surface-sunken`), not from wrapping everything in bordered cards.
- Photographs go full-bleed on phones (`-mx-5`), soft `rounded-2xl` prints on wider screens.
- Facts are a `<dl>` row split by hairlines, not a grid of identical stat boxes.
- Spacing on the 4/8 scale. Radii: `rounded-lg` inputs, `rounded-2xl` photos, `rounded-full` buttons and pills.
- Mobile bottom navigation (step 3): text labels plus 1.5px-stroke lucide icons, no
  filled active blobs. Active state is ink colour and a 2px hairline, moved with `layoutId`.
- The phone dock holds five tabs at most: the four places used every day (Home,
  Feeding, Play, Photos) and **More**, a sheet grouping the records (Growth,
  Vaccines, Health), Keepsakes, the emergency card, Notifications and Settings. On a
  page behind More, that tab shows the page's icon and name. A new section joins
  More (or a sidebar group), never the dock, unless it is used every day.
- The desktop sidebar shows every page, grouped by how often it is used and split
  by hairlines, with no group headings.

## Icons

`lucide-react` only, `strokeWidth={1.5}`, inherit text colour. No emoji in UI. No
icon in a tinted circle or square beside every item. An icon earns its place by
replacing a word (settings, back, delete), not by decorating one.

### 3D illustrations

Warm moments (keepsakes, first foods, the teething map) may use the vendored
**Fluent Emoji 3D** images (`public/assets/3d/fluent/*.webp`, MIT) through
`<Asset3D name="..." />`. These are rendered images, not OS emoji, so they look the
same on every device. Rules: never in place of a lucide action icon, never inside
running text, decorative (`alt=""`) unless the image itself carries meaning (a food
stamp's tried or not state). To add one, list it in `src/data/assets-3d.ts` and run
`npx tsx scripts/vendor-3d-assets.mts`.

## Copy

- A heading says what the section is. No subtitle that repeats it.
- Never describe what is visible ("Track your daughter's weight over time"). Let the data speak.
- No em dashes, no exclamation marks, no "Oops", no "seamless", no "Learn more →".
- Empty states say what is missing in a few words ("No photos yet"), and offer the one
  action that fixes it when that action exists.
- Errors say what happened and what to do next.

## Motion (`src/lib/motion.ts`)

- Springs are critically damped: nothing overshoots or bounces.
  `spring.snappy` for taps and toggles, `spring.gentle` for layout, sheets and the photo
  dialog, `spring.calm` for content arriving.
- `<Reveal>` (built on motion-primitives `InView`): 8px rise and fade, once. No blur,
  no cascading staggers, at most one delay to separate a focal element.
- Hover lift is 2px (`lift`), never a scale jump. Taps press to `0.96`.
- Numbers appear in place. Nothing counts up.
- Playful exceptions, all off under reduced motion: the milk bottle's liquid ripple and
  a small bounce when a feed is logged, a first-food stamp pressing into colour, the
  teething halo pulse and the sparkle on an erupted tooth.
- `prefers-reduced-motion` turns transitions off globally.

## Charts (step 4)

- One measure per chart, titled by the measure ("Weight"), not the chart type.
- The child's line in `primary` (navy, lavender in dark), 2px. WHO percentile curves in
  dusty lavender (`chart-curve`) over a lavender band (`chart-band`, 15th–85th), with the 50th strongest, labelled at the right
  edge instead of a legend.
- Only faint dashed horizontal guides, no vertical grid, no axis lines, few ticks, `tabular-nums`.
- Tooltip: small floating glass card (`bg-popover/90 backdrop-blur`, hairline border)
  with date, age at measurement, value, change since last and estimated percentile.

## Liquid glass and touch physics

- **Glass is for things that float:** the phone dock, the add button, sheets and
  drawers, toasts and the hero's Today chip. Use `<GlassSurface>` or the `glass`,
  `glass-strong` (text-dense), `glass-rim` and `glass-pill` utilities; their colours
  are the `--glass-*` tokens. Reading surfaces (letters, health notes, vaccine
  lists) stay on the plain page for contrast.
- Refraction (`liquid`) only renders in Chromium. Safari and iOS get the frosted
  glass alone, which is the designed baseline. Reduced transparency and missing
  backdrop-filter support fall back to a solid surface.
- **Press:** every `Button` squeezes to 96% on the press spring (`press` utility,
  `--ease-press`). Motion elements use `TactileButton` or `spring.press`.
  Segmented controls slide a `glass-pill` with `spring.press`.
- **Quick entry on phones** opens in `<AdaptiveSheet>`: a vaul drawer with a grab
  handle, dragged down to dismiss. On the desktop layout it is a side sheet.
- **Numbers that change** (milk today, weight, counters) roll with `<Rolling>` or
  `<RollingText>`.
- **Log confirmations** use `loggedToast("Logged 120 ml bottle · Dad", undo)`.
- Lenis smooths wheel and trackpad scrolling only; touch keeps native scrolling.
  Reduced motion turns Lenis and Motion animation off.
