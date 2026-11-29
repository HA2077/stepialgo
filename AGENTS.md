# AGENTS.md

Agent instructions for SteπAlgo. Read `PLAN.md` first; it is the source of truth
for architecture, scope, and the frozen data contract. Read `README.md` for the
current code map and development commands. This file covers practical rules for
agents working in this repository.

## Project snapshot

- React + TypeScript + Vite frontend.
- Pure Python algorithms in `public/python/`, executed in-browser by Pyodide in
  a Web Worker.
- Frozen TypeScript contract in `src/core/types.ts` and frozen Python `Step`
  dictionary schema.
- `src/data/registry.ts` is the single algorithm registration point.
- `src/tests/` contains Vitest suites. `tests_py/` contains pytest suites.

## Required verification

Run these before reporting completion unless the task is docs-only or a command
is genuinely unavailable:

```bash
npm test
npm run lint
npx tsc --noEmit -p tsconfig.app.json
npm run build
python3 -m pytest tests_py  # once tests_py contains tests
```

- Root `npx tsc --noEmit` checks nothing because `tsconfig.json` has `files: []`.
  Always use `-p tsconfig.app.json` for the real typecheck.
- If `tests_py/` has no tests, say so rather than claiming pytest passed.
- Docs-only changes may skip code tests, but validate documented commands and
  paths.
- Report the exact commands run and their results.

## Hard rules

- Implement only the requested issue. Do not refactor unrelated modules.
- Do not modify `src/core/types.ts` or the Python `Step` schema without explicit
  approval.
- Do not add, remove, or upgrade dependencies without explicit approval.
- Do not commit, amend, push, or create pull requests unless explicitly asked.
- Do not add deployment workflows, CI changes, or GitHub Pages configuration
  unless the task is specifically about deployment.
- Do not rewrite `PLAN.md`, `README.md`, or `LICENSE` unless the task is about
  those files.
- Do not leave temporary files, logs, screenshots, or browser profiles in the
  repository or user home.
- Never commit secrets, tokens, credentials, or generated local configuration.
- Do not claim a feature is complete without running the applicable checks.
- Preserve user changes. Read files before editing them.

## Architecture map

```text
src/core/types.ts          Frozen Step and visualizer data contracts
src/core/clone.ts          structuredClone helper
src/core/pyWorker.ts       Pyodide module worker and JSON bridge
src/core/pyRunner.ts       Worker singleton and runPythonAlgorithm API
src/core/useStepPlayer.ts  Playback, speed, seek, keyboard controls
src/core/sound.ts          Web Audio tones and mute state
src/data/registry.ts       Algorithm metadata, generators, lookup helpers
src/tests/                 Vitest suites
public/python/             Pure Python algorithms
tests_py/                  Native pytest suites
```

## Coding conventions

- TypeScript strict mode is enabled.
- Use single quotes, no semicolons, and the existing formatting style.
- Use `import type` for type-only imports.
- Do not add comments unless they explain why the code cannot show it.
- Keep React logic in function components and hooks. Avoid unnecessary
  abstractions, wrappers, or configuration.
- Use Tailwind utility classes only. Do not create per-component CSS files.
- Support dark and light themes with Tailwind `dark:` variants.
- Prefer existing helpers and patterns over new dependencies.
- Keep values in the form the platform already provides where practical.

## Python conventions

- Use only the standard library (`json`, `math`, `heapq`, `collections`,
  `random`).
- Every algorithm file exposes `def run(input_data):`.
- Return a list of Step dictionaries matching the frozen schema.
- Append copies or deep copies when recording `state`.
- Step `0` must be the initial state; the final step must be complete.
- `pseudoLine` is 1-based and must point into the actual Python source.
- `toneValue` is `None` or a float in `[0, 1]`.
- No `print()` spam, DOM access, JavaScript calls, or external packages.

## Asset and URL rules

- Python files are fetched through `runPythonAlgorithm(entry.pyPath, input)`.
- `pyPath` is relative to `public/`, for example
  `python/sorting/insertion_sort.py`.
- Never hardcode `/python/...` or absolute asset URLs. `pyRunner.ts` already
  applies `import.meta.env.BASE_URL`.
- Vite base path is `/stepialgo/`; keep relative asset handling compatible with
  GitHub Pages.

## Change workflows

### Add a Python algorithm

1. Add the pure implementation under `public/python/<category>/`.
2. Add or update tests under `tests_py/`.
3. Add one metadata entry to `ALGORITHMS` in `src/data/registry.ts`.
4. Run the required verification commands.

Do not create separate registries, switch statements, or per-algorithm UI maps.
The registry entry is the only registration step needed for UI discovery.

### Add or change TypeScript behavior

1. Find the relevant core module and its callers before editing.
2. Keep the change scoped and use existing helpers.
3. Add or update a Vitest test under `src/tests/`.
4. Run the required verification commands.

### Add tests

- Vitest tests belong in `src/tests/*.test.ts`.
- Add `// @vitest-environment jsdom` for DOM or React hook tests.
- React hook tests use `@testing-library/react`.
- Python tests belong in `tests_py/test_*.py`.
- Test new non-trivial logic: branches, loops, parsers, money/security logic,
  and externally visible behavior.

## Definition of done

- The requested behavior is implemented with no unrelated changes.
- Frozen contracts remain unchanged unless explicitly approved.
- New non-trivial logic has a focused test or self-check.
- Required checks pass, or blockers are reported clearly.
- No temporary artifacts remain.
- Final response lists changed files and verification results.
