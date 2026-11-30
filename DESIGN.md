# SteπAlgo — Design System

Source of truth for colours, type, layout, and component styling. Implementation
lives in `src/components/` and uses Tailwind CSS utility classes only. Dark mode
is the default; every component must also work in light mode through `dark:`
variants.

## 1. Direction

A calm grey workspace with a white canvas floating on top. Most of the screen is
quiet; strong blue marks the one action or current selection, and bright green
marks progress and success. No decorative chrome, no hover tooltips, no colour
legend bars, no gradients on content surfaces.

## 2. Colour tokens

The Tailwind palette below maps to utility classes. Use the named class, not a
raw hex value, inside components.

| Token | Light | Dark | Tailwind examples | Use |
| --- | --- | --- | --- | --- |
| `app` | `#F3F5F9` | `#0B1220` | `bg-slate-100 dark:bg-slate-950` | Page background |
| `canvas` | `#FFFFFF` | `#111A2B` | `bg-white dark:bg-slate-900` | Main workspace surface |
| `raised` | `#F8FAFC` | `#16233A` | `bg-slate-50 dark:bg-slate-800` | Bars, inputs, secondary panels |
| `line` | `#D8DFE9` | `#24344D` | `border-slate-200 dark:border-slate-700` | Borders and dividers |
| `ink` | `#0F1B2D` | `#E8EEF8` | `text-slate-900 dark:text-slate-100` | Primary text |
| `muted` | `#5B6B80` | `#9FB0C7` | `text-slate-500 dark:text-slate-400` | Secondary text |
| `brand` | `#2563EB` | `#3B82F6` | `bg-blue-600 dark:bg-blue-500` | Primary action, selected state |
| `brand-strong` | `#1D4ED8` | `#60A5FA` | `bg-blue-700 dark:bg-blue-400` | Hover / emphasis |
| `brand-soft` | `#DBEAFE` | `#172554` | `bg-blue-100 dark:bg-blue-950` | Selected background |
| `success` | `#16A34A` | `#4ADE80` | `bg-green-600 dark:bg-green-400` | Ready state, progress |
| `success-soft` | `#DCFCE7` | `#052E16` | `bg-green-100 dark:bg-green-950` | Success background |
| `danger` | `#DC2626` | `#F87171` | `text-red-600 dark:text-red-400` | Errors only |

Semantic visualizer roles reuse these tokens: active/compare are blue,
sorted/path are green, range is blue-soft, visited is slate, frontier is amber.

## 3. Typography

System UI stack, no web fonts. Weights: 400 body, 500 controls, 600 headings.

| Role | Tailwind | Notes |
| --- | --- | --- |
| Brand | `text-lg font-semibold tracking-tight` | `SteπAlgo` in the navbar |
| Section title | `text-sm font-semibold` | Category tabs, panel headers |
| Body | `text-sm` | Default |
| Caption | `text-xs` | Metadata, runtime pill |
| Numeric | `font-mono text-sm tabular-nums` | Steps, speed, counters |

## 4. Layout and spacing

- App shell: full-height column. Navbar is 64px, translucent and blurred so the
  page tint shows through. Workspace grows. Playback bar sits at the bottom of
  the canvas.
- Workspace grid: `lg:grid-cols-[240px_minmax(0,1fr)_264px]
  xl:grid-cols-[256px_minmax(0,1fr)_300px]` — picker, canvas, insights. On
  phones it stacks in the same order.
- Content width: `mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8`.
- Spacing scale: 4, 8, 12, 16, 24, 32 (`gap-1` … `gap-8`).
- Radii: controls `rounded-lg`, icon tiles `rounded-2xl`, panels `rounded-xl`,
  pills `rounded-full`.
- Shadows: one soft elevation for a panel (`shadow-sm`). Blue glows belong to
  the primary action only (`shadow-blue-600/30`), never to content surfaces.
- Focus: `focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-blue-500 focus-visible:ring-offset-2
  dark:focus-visible:ring-offset-slate-950`.

## 5. Components

### Navbar (`Navbar.tsx`)

Left: π mark in a blue rounded square (tilts slightly on hover) plus the
`SteπAlgo` wordmark. Centre: a segmented switcher for `Visualizer` and
`Race Mode` with a glyph each; the selected segment is a raised capsule in the
canvas colour. Right: a runtime pill (`usePyodideStatus()`) whose dot pulses
green when ready, amber when loading, red when errored; then a square icon
button that toggles dark and light.

### AlgorithmPicker (`AlgorithmPicker.tsx`)

A panel with a vertical stack of category rows (`Sorting`, `Searching`, `Graph`,
`Backtracking`, `Esoteric`), each with its own glyph and an algorithm count, and
a scrollable list of algorithm buttons for the active category. Selection is
driven by `src/data/registry.ts`; never duplicate algorithm names in the UI.
The selected algorithm shows its average complexity in mono type and a blue
bar on the leading edge. Rows enter with a short staggered fade.

### PlaybackBar (`PlaybackBar.tsx`)

One row: Reset, Step back, Play/Pause (filled blue, lifts and glows on hover,
pulses while playing), Step forward, timeline range, speed presets
(`0.25×`–`4×`, stacked selector on phones), mute toggle that turns blue when
muted. Controls are disabled when there are no steps. Keyboard shortcuts stay in
`useStepPlayer`.

### CountersPanel (`CountersPanel.tsx`)
Three live figures (compares, writes, visited) that count up when the trace
advances, a comparison sparkline, and the current step note with its source line.

### ComplexityPanel (`ComplexityPanel.tsx`)

Best / average / worst / space rows in mono type plus the registry pseudocode,
numbered line by line. The step's active pseudocode line is tinted blue.

### InputControls (`InputControls.tsx`)

A compact strip above the canvas: Random / Best / Worst case, a size slider,
a one-line input summary, Shuffle and Clear. Every control maps to
`generateInput` in the registry, so the UI never invents input data.

### Visualizer (`Visualizer.tsx`)

The canvas is the largest surface on screen and the one thing that changes.
It picks a renderer from the category:

- `BarsView` (sorting, esoteric): bars grow from the floor, value labels on
  `sm` and up, blue for the active pair, green once a value is locked.
- `CellsView` (searching): a grid of cells with index captions; the range is
  tinted blue, the probe is filled blue, eliminated cells are struck through,
  and a hit turns green with a check.
- `GraphView` (graph): a ring of labelled nodes over outcome lines, amber for
  the frontier and green for the reached path.
- `BoardView` (backtracking): an n×n board with ♛ queens, red for a threatened
  square and green for a solved board.

Every renderer shares a one-line status strip (`aria-live="polite"`) with the
step note. Until the Python files land, the page builds a **preview** trace in
the browser from `src/core/previewRun.ts` and shows a `preview` badge; a real
trace replaces it once `runPythonAlgorithm` returns steps.

## 5.1 Motion

- Motion is opt-in with `motion-safe:` and short: 150–360ms, ease-out.
- Defined once in `src/index.css` under `@theme`: `animate-fade-in`,
  `animate-slide-in`, `animate-rise`. Do not add per-component keyframes.
- `prefers-reduced-motion` collapses every animation and transition to 1ms and
  number counters jump straight to their value.
- No looping decoration except the playback pulse and the runtime dot.

## 6. Themes

- Dark is applied on load: `<html class="dark">` plus `classList.toggle('dark')`
  from the app shell. The choice is remembered in `localStorage` under
  `stepialgo-theme`; no stored value means dark.
- Every surface uses the paired classes in the token table. A component that
  only looks right in one theme is incomplete.
- Avoid pure black and pure white in dark mode; use the slate ramp above.

## 7. Accessibility

- All icon-only buttons need an `aria-label`.
- Maintain a visible `focus-visible` ring.
- Text contrast: `slate-500` on white and `slate-400` on `slate-950` are the
  minimum for secondary text.
- Respect `prefers-reduced-motion`: playback speed is user-controlled; do not
  add decorative looping animation.
