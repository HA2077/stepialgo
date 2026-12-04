import { useEffect, useState } from 'react'
import { PlaybackBar } from '../components/PlaybackBar'
import { cloneState } from '../core/clone'
import { runPythonAlgorithm } from '../core/pyRunner'
import { playStepTone } from '../core/sound'
import type {
  AlgorithmCategory,
  InputCaseType,
  SortState,
  Step,
} from '../core/types'
import { useStepPlayer } from '../core/useStepPlayer'
import {
  isSearchInput,
  isSearchState,
  isSortState,
} from '../core/visualizerData'
import { getAlgorithmById, getAlgorithmsByCategory } from '../data/registry'
import { BarsView } from '../renderers/BarsView'
import { CellsView } from '../renderers/CellsView'

const DEFAULT_SIZE = 12
const RACE_CATEGORIES: AlgorithmCategory[] = [
  'sorting',
  'searching',
  'esoteric',
]

const CASES: InputCaseType[] = ['random', 'best', 'worst']

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-stone-900'

const chip =
  `rounded-md border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${focusRing}`

function raceInputFor(
  algorithmId: string,
  caseType: InputCaseType,
  size: number,
): unknown {
  const algorithm = getAlgorithmById(algorithmId)
  return algorithm ? algorithm.generateInput(caseType, size) : null
}

export function RacePage() {
  const [category, setCategory] = useState<AlgorithmCategory>('sorting')
  const [algorithmA, setAlgorithmA] = useState(
    () => getAlgorithmsByCategory('sorting')[0]?.id ?? '',
  )
  const [algorithmB, setAlgorithmB] = useState(
    () => getAlgorithmsByCategory('sorting')[1]?.id ?? '',
  )
  const [caseType, setCaseType] = useState<InputCaseType>('random')
  const [size, setSize] = useState(DEFAULT_SIZE)
  const [runToken, setRunToken] = useState(0)
  const [sharedInput, setSharedInput] = useState<unknown>(null)

  const [stepsA, setStepsA] = useState<Step<unknown>[]>([])
  const [stepsB, setStepsB] = useState<Step<unknown>[]>([])
  const [errorA, setErrorA] = useState<string | null>(null)
  const [errorB, setErrorB] = useState<string | null>(null)
  const [loadingA, setLoadingA] = useState(false)
  const [loadingB, setLoadingB] = useState(false)

  const algorithms = getAlgorithmsByCategory(category)
  const metaA = getAlgorithmById(algorithmA)
  const metaB = getAlgorithmById(algorithmB)

  useEffect(() => {
    if (!metaA || !metaB) return

    let cancelled = false
    const input = raceInputFor(algorithmA, caseType, size)

    // oxlint-disable-next-line react/set-state-in-effect -- runs start from the Pyodide worker, not an event
    setLoadingA(true)
    setLoadingB(true)
    setErrorA(null)
    setErrorB(null)
    setStepsA([])
    setStepsB([])
    setSharedInput(input)

    runPythonAlgorithm(metaA.pyPath, cloneState(input))
      .then((result) => {
        if (!cancelled) setStepsA(result.steps)
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setErrorA(reason instanceof Error ? reason.message : String(reason))
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingA(false)
      })

    runPythonAlgorithm(metaB.pyPath, cloneState(input))
      .then((result) => {
        if (!cancelled) setStepsB(result.steps)
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setErrorB(reason instanceof Error ? reason.message : String(reason))
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingB(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    category,
    algorithmA,
    algorithmB,
    metaA,
    metaB,
    caseType,
    size,
    runToken,
  ])

  const timelineSteps = stepsA.length >= stepsB.length ? stepsA : stepsB
  const player = useStepPlayer(timelineSteps, (step) =>
    playStepTone(step.toneValue),
  )
  const totalSteps = timelineSteps.length
  const bothFinished =
    stepsA.length > 0 && stepsB.length > 0 && player.currentIndex >= totalSteps - 1
  const indexFor = (steps: Step<unknown>[]) =>
    steps.length === 0 ? 0 : Math.min(player.currentIndex, steps.length - 1)
  const indexA = indexFor(stepsA)
  const indexB = indexFor(stepsB)
  const searchTarget = isSearchInput(sharedInput) ? sharedInput.target : 0

  function changeCategory(next: AlgorithmCategory) {
    const nextAlgorithms = getAlgorithmsByCategory(next)
    setCategory(next)
    setAlgorithmA(nextAlgorithms[0]?.id ?? '')
    setAlgorithmB(nextAlgorithms[1]?.id ?? nextAlgorithms[0]?.id ?? '')
    setRunToken((token) => token + 1)
  }

  function changeAlgorithmA(id: string) {
    setAlgorithmA(id)
    if (id === algorithmB) {
      setAlgorithmB(algorithms.find((entry) => entry.id !== id)?.id ?? id)
    }
  }

  function changeAlgorithmB(id: string) {
    setAlgorithmB(id)
    if (id === algorithmA) {
      setAlgorithmA(algorithms.find((entry) => entry.id !== id)?.id ?? id)
    }
  }

  function renderVisualizer(step: Step<unknown> | undefined) {
    if (!step) return null
    if ((category === 'sorting' || category === 'esoteric') && isSortState(step.state)) {
      return <BarsView step={step as Step<SortState>} />
    }
    if (category === 'searching' && isSearchState(step.state)) {
      return <CellsView step={step as Step<number[]>} target={searchTarget} />
    }
    return null
  }

  const slots = [
    {
      key: 'A',
      meta: metaA,
      steps: stepsA,
      index: indexA,
      error: errorA,
      loading: loadingA,
    },
    {
      key: 'B',
      meta: metaB,
      steps: stepsB,
      index: indexB,
      error: errorB,
      loading: loadingB,
    },
  ]

  const winnerName =
    stepsA.length < stepsB.length
      ? metaA?.name
      : stepsB.length < stepsA.length
        ? metaB?.name
        : null

  return (
    <div className="flex flex-col gap-4 motion-safe:animate-page-in">
      <section
        aria-label="Race setup"
        className="flex flex-wrap items-end gap-x-5 gap-y-3 rounded-lg border border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900"
      >
        <div role="group" aria-label="Race category" className="flex flex-wrap gap-1">
          {RACE_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => changeCategory(item)}
              className={`${chip} ${
                category === item
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300 hover:text-stone-900 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-600 dark:hover:text-stone-100'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
            Algorithm A
          </span>
          <select
            aria-label="Algorithm A"
            value={algorithmA}
            onChange={(event) => changeAlgorithmA(event.target.value)}
            className={`h-8 rounded-md border border-stone-200 bg-white px-2 font-mono text-[11px] text-stone-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 ${focusRing}`}
          >
            {algorithms.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
            Algorithm B
          </span>
          <select
            aria-label="Algorithm B"
            value={algorithmB}
            onChange={(event) => changeAlgorithmB(event.target.value)}
            className={`h-8 rounded-md border border-stone-200 bg-white px-2 font-mono text-[11px] text-stone-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 ${focusRing}`}
          >
            {algorithms.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>

        <div role="group" aria-label="Race input case" className="flex flex-wrap gap-1">
          {CASES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={caseType === item}
              onClick={() => setCaseType(item)}
              className={`${chip} ${
                caseType === item
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300 hover:text-stone-900 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-600 dark:hover:text-stone-100'
              }`}
            >
              {item === 'best' ? 'Best Case' : item === 'worst' ? 'Worst Case' : 'Random'}
            </button>
          ))}
        </div>

        <label className="flex min-w-40 items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
            size
          </span>
          <input
            type="range"
            aria-label="Race array size"
            min={5}
            max={80}
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
            className={`h-1 w-full cursor-pointer accent-emerald-700 dark:accent-emerald-400 ${focusRing}`}
          />
          <span className="w-6 text-right font-mono text-[11px] tabular-nums text-stone-600 dark:text-stone-300">
            {size}
          </span>
        </label>

      </section>

      {bothFinished ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 dark:border-emerald-400/40 dark:bg-emerald-400/10 dark:text-emerald-100"
        >
          {winnerName ? (
            <>
              <strong>{winnerName}</strong> finished in{' '}
              {Math.min(stepsA.length, stepsB.length)} steps vs.{' '}
              {winnerName === metaA?.name ? metaB?.name : metaA?.name}'s{' '}
              {Math.max(stepsA.length, stepsB.length)} steps.
            </>
          ) : (
            <>
              <strong>{metaA?.name}</strong> and <strong>{metaB?.name}</strong>{' '}
              both finished in {stepsA.length} steps.
            </>
          )}
        </div>
      ) : null}

      <section aria-label="Race results" className="grid gap-4 md:grid-cols-2">
        {slots.map((slot) => {
          const step = slot.steps[slot.index]
          return (
            <div
              key={slot.key}
              className="flex min-h-[480px] flex-col overflow-hidden rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 px-4 py-3 dark:border-stone-800">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                    Slot {slot.key}
                  </span>
                  <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-50">
                    {slot.meta?.name ?? 'Unavailable'}
                  </h2>
                </div>
                <span className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
                  {slot.loading
                    ? 'running'
                    : slot.error
                      ? 'error'
                      : `${slot.steps.length} total steps`}
                </span>
              </div>

              <div className="trace-grid flex min-h-0 flex-1 items-stretch justify-center overflow-hidden p-4 sm:p-5">
                {slot.loading ? (
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                    Running Python
                  </p>
                ) : slot.error ? (
                  <p className="max-w-sm break-words text-center font-mono text-[11px] text-rose-600 dark:text-rose-400">
                    {slot.error}
                  </p>
                ) : step ? (
                  <div className="h-full min-h-0 w-full">
                    {renderVisualizer(step)}
                  </div>
                ) : (
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    No trace yet.
                  </p>
                )}
              </div>

              <dl className="grid grid-cols-3 divide-x divide-stone-200 border-y border-stone-200 py-2 dark:divide-stone-800 dark:border-stone-800">
                {[
                  ['Comparisons', step?.counters.comparisons ?? 0],
                  [
                    'Writes / Visited',
                    `${step?.counters.writes ?? 0} / ${step?.counters.visited ?? 0}`,
                  ],
                  ['Total Steps', slot.steps.length],
                ].map(([label, value]) => (
                  <div key={String(label)} className="px-3">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400">
                      {label}
                    </dt>
                    <dd className="mt-1 font-mono text-sm tabular-nums text-stone-900 dark:text-stone-100">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="border-t border-stone-200 px-4 py-3 dark:border-stone-800">
                <p className="mb-2 truncate font-mono text-[10px] text-stone-500 dark:text-stone-400">
                  {step?.note || 'Ready.'}
                </p>
              </div>
            </div>
          )
        })}
      </section>

      <div className="rounded-lg border border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900">
        <PlaybackBar
          currentIndex={player.currentIndex}
          totalSteps={totalSteps}
          isPlaying={player.isPlaying}
          speedMultiplier={player.speedMultiplier}
          onPlayPause={player.togglePlay}
          onStepBack={player.stepBackward}
          onStepForward={player.stepForward}
          onReset={player.reset}
          onSeek={player.seekTo}
          onSpeedChange={player.setSpeed}
        />
      </div>
    </div>
  )
}
