# SteπAlgo

Internal development notes for SteπAlgo, an interactive step-by-step algorithm
visualizer. Python algorithms run in the browser through Pyodide in a Web
Worker; React and TypeScript render the recorded `Step<State>` snapshots.

## Current state

- Core contracts, Pyodide bridge, playback hook, sound helper, and algorithm
  registry are implemented.
- Vitest coverage exists for playback, sound, and registry behavior.
- The bars renderer and sorting/searching input controls are implemented;
  remaining visualizers are still in progress.
- Only `public/python/hello_test.py` exists today. Registry `pyPath` values
  point at planned Python files, so runs will 404 until those files are added.

## Prerequisites

Verified locally with:

- Node.js `24.15.0`
- npm `12.2.0`
- Python `3.12.3` for native algorithm tests

Pyodide `0.27.0` is fetched from jsDelivr on first worker use, so in-browser
runs need network access.

## Commands

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Start the Vite dev server |
| `npm test` | Run Vitest once |
| `npm run lint` | Run oxlint |
| `npx tsc --noEmit -p tsconfig.app.json` | Typecheck the application |
| `npm run build` | Typecheck and build to `dist/` |
| `npm run preview` | Preview the production build |
| `python3 -m pytest tests_py` | Run native Python tests when present |

The root `npx tsc --noEmit` command checks nothing because the root
`tsconfig.json` has `files: []`. Use the `-p tsconfig.app.json` command above.

## Code map

```text
src/
  core/
    types.ts          Frozen Step, Counters, Graph, Queens, and category contracts
    clone.ts          structuredClone helper
    pyWorker.ts       Pyodide module worker and JSON bridge
    pyRunner.ts       Worker singleton, Python runner API, runtime status hook
    useStepPlayer.ts  Playback state, speed control, keyboard shortcuts
    sound.ts          Web Audio tone synthesis and mute state
    visualizerData.ts Custom input parser and sort-state guard
  components/
    InputControls.tsx Presets, size slider, validated custom input, clear
  renderers/
    BarsView.tsx      Proportional bars, highlight colors, auxiliary row
  data/
    registry.ts       Algorithm metadata, Big-O, pseudocode, input generators
  tests/              Vitest suites
public/python/        Pure Python algorithm implementations
tests_py/             Native pytest suites
```

## Runtime flow

1. Read an `AlgorithmMeta` entry from `src/data/registry.ts`.
2. Call `generateInput(caseType, size)`, or use a validated custom array. For
   searching, a custom array uses its first value as `target`.
3. Call `runPythonAlgorithm(entry.pyPath, input)`.
4. The worker fetches the Python source, executes `run(input_data)`, and
   returns `Step<State>[]` plus the source text.
5. `useStepPlayer` advances through steps; views and sound consume the current
   step.

`pyPath` values are relative to `public/`, for example
`python/sorting/insertion_sort.py`. `pyRunner.ts` prepends
`import.meta.env.BASE_URL`, so do not hardcode `/python/...` URLs.

## Python algorithm contract

Every algorithm file must expose:

```python
def run(input_data):
    return [...]
```

Each returned step must match the frozen schema:

- `state`: immutable snapshot of the visualizer state; sorting steps use
  `{"array": [...], "auxiliary": [...]}` with `auxiliary` optional
- `highlights`: mapping of highlight roles to flat indices
- `counters`: `comparisons`, `writes`, and `visited`
- `note`: plain-English explanation
- `pseudoLine`: 1-based line number in the Python source
- `toneValue`: optional normalized pitch value in `[0, 1]`

Rules:

- Use only the Python standard library (`json`, `math`, `heapq`,
  `collections`, `random`).
- Copy state when recording steps; do not append mutable references.
- Step `0` is the initial state; the final step is the completed state.
- No printing, DOM access, or JavaScript calls.

## Adding an algorithm

1. Add the pure Python implementation under `public/python/<category>/`.
2. Add or update the pytest suite under `tests_py/`.
3. Add one entry to `ALGORITHMS` in `src/data/registry.ts` with `pyPath`,
   Big-O metadata, lecture note, pseudocode, and `generateInput`.
4. Run the verification commands above.

The registry is the single registration point. Do not add parallel lookup maps,
switch statements, or per-algorithm UI registration.

## Testing notes

- Vitest tests live in `src/tests/`.
- DOM tests use a per-file `// @vitest-environment jsdom` comment.
- React hook tests use `@testing-library/react`.
- `sound.test.ts` mocks `AudioContext`; real browser audio still needs a manual
  check.
- Python tests run natively with pytest and do not need Pyodide.

## Deployment

- Vite is configured with `base: '/stepialgo/'`.
- `npm run build` writes the static site to `dist/`.
- `.github/workflows/deploy.yml` deploys `dist/` to GitHub Pages on pushes to
  `main` and via manual dispatch. Set Pages source to "GitHub Actions" in the
  repository settings before the first deploy.

## License

MIT. See `LICENSE`.
