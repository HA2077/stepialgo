# SteπAlgo — Design System

The visual source of truth for SteπAlgo. Components use Tailwind CSS utility
classes only; there are no per-component stylesheets. Dark mode is the default
and every surface must also work in light mode through `dark:` variants.

## 1. Direction

A quiet instrument panel, not a dashboard. Warm stone neutrals carry the page;
one white canvas floats on top and behaves like a readout surface. Emerald is
the only strong colour: it marks the selected row, the primary transport
action, ready state, and completed progress. Amber marks a waiting frontier,
rose is reserved for errors and elimination.

Structural details do the styling work: hairline borders, mono micro-labels,
registration marks at the canvas corners, and one subtle dot grid. No gradient
washes, no glass panels, no colour-legend bars, and no hover tooltips.

## 2. Colour tokens

Use the named Tailwind class, never a raw hex value, inside components.

| Token | Light | Dark | Tailwind examples | Use |
| --- | --- | --- | --- | --- |
| `app` | `#F5F5F4` | `#0C0A09` | `bg-stone-100 dark:bg-stone-950` | Page background |
| `canvas` | `#FFFFFF` | `#1C1917` | `bg-white dark:bg-stone-900` | Canvas surface |
| `raised` | `#FAFAF9` | `#292524` | `bg-stone-50 dark:bg-stone-800` | Inputs, readout cells |
| `line` | `#E7E5E4` | `#292524` | `border-stone-200 dark:border-stone-800` | Borders and dividers |
| `ink` | `#1C1917` | `#F5F5F4` | `text-stone-900 dark:text-stone-100` | Primary text |
| `muted` | `#78716C` | `#A8A29E` | `text-stone-500 dark:text-stone-400` | Secondary text, micro-labels |
| `brand` | `#047857` | `#34D399` | `bg-emerald-700 dark:bg-emerald-400` | Selection, primary action |
| `brand-soft` | `#ECFDF5` | `#022C22` at 60% | `bg-emerald-50 dark:bg-emerald-400/5` | Selected row |
| `success` | `#059669` | `#34D399` | `bg-emerald-600 dark:bg-emerald-400` | Ready, progress |
| `warning` | `#F59E0B` | `#FBBF24` | `bg-amber-500 dark:bg-amber-400` | Loading, frontier |
| `danger` | `#E11D48` | `#FB7185` | `text-rose-600 dark:text-rose-400` | Errors, elimination |

### Visualizer roles

When the renderers land, they map the frozen `HighlightRole` values onto these
tokens so every view reads the same:

- `active` — brand emerald
- `compare` — warning amber, kept distinct from `active`
- `swap` — danger rose
- `range` — brand-soft with a brand border
- `visited` — stone raised
- `frontier` — warning amber
- `path`, `sorted` — success emerald

## 3. Typography

Two real typefaces, loaded from Google Fonts in `index.html` and exposed to
Tailwind in `src/index.css` under `@theme`:

- **IBM Plex Sans** — UI and prose, weights 400/500/600.
- **JetBrains Mono** — labels, indices, counters, speed, source data, weights
  400/500/600.

| Role | Tailwind | Notes |
| --- | --- | --- |
| Brand | `text-[15px] font-semibold tracking-tight` | `SteπAlgo`, π in brand emerald |
| Page title | `text-xl font-semibold tracking-tight` | Algorithm name |
| Body | `text-sm` / `text-base` | Notes use `leading-relaxed` |
| Micro-label | `font-mono text-[10px] uppercase tracking-[0.2em]` | Section and state labels |
| Data | `font-mono text-[11px] tabular-nums` | Step counts, complexity |
| Readout | `font-mono text-5xl font-medium tabular-nums` | Current step ordinal |

Sentence case for prose; uppercase is reserved for mono micro-labels.

## 4. Layout and spacing

- App shell: full-height column. Navbar is 56 px, sticky, with a hairline
  border. The workspace grows; the playback bar sits at the bottom of the
  canvas.
- Workspace: `md:grid-cols-[248px_minmax(0,1fr)]` — picker rail then canvas.
  On phones the two stack in the same order. From `md` the canvas grows to
  `calc(100vh - 7rem)` so the playback bar sits on the bottom edge of the
  viewport instead of leaving dead space below.
- Content width: `mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8`.
- Spacing scale: 4, 8, 12, 16, 24, 32 px (`gap-1` … `gap-8`).
- Radii: `rounded-md` for controls and the brand tile, `rounded-lg` for panels
  and the canvas. No pills except status dots.
- Elevation: borders instead of shadows. The only filled surface is the
  primary transport button.
- The canvas body uses `.trace-grid`, a 24 px dot grid defined once in
  `src/index.css`. Two corner registration marks frame it.

## 5. Components

### Navbar (`src/components/Navbar.tsx`)

Left: the logo mark — a rounded tile with three bars rising under one top bar —
plus the `SteπAlgo` wordmark, with π in brand emerald. The inline mark in the
navbar swaps its tile and bar colours with the theme, and
`public/logo-dark.svg` / `logo-light.svg` swap as the favicon. The same
geometry is used everywhere.
Centre: `Visualizer` / `Race Mode` text tabs with a 2 px brand underline on the
active tab. Right: a mono runtime status line (`usePyodideStatus()`) with a
coloured dot — emerald ready, amber loading, rose error — and a ghost theme
toggle. The status line is hidden below `sm` so the tabs keep their space.

### AlgorithmPicker (`src/components/AlgorithmPicker.tsx`)

A left rail. A mono `Category` header sits above five vertical category rows,
each with a right-aligned registry count. The active category and algorithm use
a 2 px brand left border with a brand-soft fill. Below a hairline, the
algorithm list shows a zero-padded index, the registry name, and its average
complexity in mono. The list scrolls inside the rail; names and metadata come
only from `src/data/registry.ts`.

### PlaybackBar (`src/components/PlaybackBar.tsx`)

Reset, step back, play/pause, step forward, a timeline range input, a mono
`01 / 10` counter, a speed select (`0.25×`–`4×`), and a mute toggle wired to
`src/core/sound.ts`. The play button is the one filled brand control. Disabled
controls drop to 35% opacity. A second mono line on `md` and up documents the
keyboard shortcuts with `<kbd>` chips.

### App shell (`src/App.tsx`)

The shell owns the theme, view, category, algorithm, run state, and playback.
Changing the algorithm clears the old trace and calls
`runPythonAlgorithm(entry.pyPath, entry.generateInput('random', 12))`. The
canvas header shows a mono `category / trace` eyebrow, the algorithm name, its
complexity, and a live state dot. While Python computes, the canvas shows a
spinner and `Running Python`. A failed fetch or Python error shows a bordered
`Trace error` readout; the shell stays usable. A loaded trace is displayed as a
readout: large step ordinal, step note, then Comparisons / Writes / Visited
columns. New steps reset `useStepPlayer` to step 0 and pause.

## 6. Motion

Motion follows the shared loader language: explain, never decorate. No springs,
no overshoot, no slide or scale, and nothing spins.

- Page or view change: 100 ms opacity fade from `0.72` to `1`.
- Algorithm or trace-phase change: 180 ms opacity fade from `0.72` to `1`.
- Theme change: 180 ms colour transition on backgrounds, borders, text, and SVG
  fills; the logo tile, bars, and favicon swap with the theme.
- Hover fills, borders, and glyph colours: 150 ms ease; geometry never moves.
- Loading is three opacity-pulsed dots under the `Running Python` label. There
  is no spinner and no looping decoration beyond that functional pulse.
- `prefers-reduced-motion` collapses every animation and transition to 1 ms.
  The theme colour transition is the one exception: it stays at its short
  180 ms duration because it is a colour-only fade.

## 7. Themes

- Dark is the default: `index.html` ships `<html class="dark">` and the shell
  toggles the class. The toggle is intentionally session-only for this
  milestone.
- Every surface uses the paired classes from the token table. A component that
  only looks right in one theme is incomplete.
- Light mode is warm paper (`stone-100`), not a blue-tinted grey. Avoid pure
  black and pure white in the canvas.

## 8. Accessibility

- Icon-only buttons have an `aria-label`; the play and mute toggles also set
  `aria-pressed`.
- Every focusable control keeps a visible
  `focus-visible:ring-2 focus-visible:ring-emerald-600` ring with an offset.
- Loading and runtime status are announced through `role="status"` /
  `aria-live="polite"`.
- Secondary text never drops below `stone-500` on light or `stone-400` on dark.
- Playback shortcuts stay global (`Space`, `ArrowLeft`, `ArrowRight`) but yield
  to text fields, selects, content-editable regions, and Space on focused
  buttons or links.
- The dot grid and corner marks are decorative and hidden from assistive
  technology.

## 9. Milestone scope

This document covers the shell added by issue #1. Renderers, input controls,
complexity panels, source inspection, and Race Mode content are separate
milestones; they must reuse these tokens rather than introduce new ones.
