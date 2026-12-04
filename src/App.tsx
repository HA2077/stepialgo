import { useEffect, useState } from 'react'
import { ComplexityPanel } from './components/ComplexityPanel'
import { InputControls } from './components/InputControls'
import { Navbar } from './components/Navbar'
import type { AppView } from './components/Navbar'
import { HomePage } from './pages/HomePage'
import { RacePage } from './pages/RacePage'
import { PlaybackBar } from './components/PlaybackBar'
import { PseudocodePanel } from './components/PseudocodePanel'
import { runPythonAlgorithm } from './core/pyRunner'
import { playStepTone } from './core/sound'
import type {
  AlgorithmCategory,
  GraphInput,
  GraphState,
  InputCaseType,
  QueensState,
  SortState,
  Step,
} from './core/types'
import { useStepPlayer } from './core/useStepPlayer'
import {
  isGraphState,
  isQueensState,
  isSearchInput,
  isSearchState,
  isSortState,
} from './core/visualizerData'
import { getAlgorithmById, getAlgorithmsByCategory } from './data/registry'
import { BarsView } from './renderers/BarsView'
import { BoardView } from './renderers/BoardView'
import { CellsView } from './renderers/CellsView'
import { GridView } from './renderers/GridView'
import { NetworkView } from './renderers/NetworkView'
import type { GridConfig } from './utils/gridToGraphAdapter'
import { emptyNetworkGraph, networkPreset } from './utils/networkGraph'
import { createGrid, gridToGraph, resetGrid } from './utils/gridToGraphAdapter'
import {
  clearMaze,
  generateMaze,
  generateRandomScatter,
  generateWeightedTerrain,
} from './utils/mazeGen'

const DEFAULT_SIZE = 12

const CATEGORY_PILLS: { id: AlgorithmCategory; label: string }[] = [
  { id: 'sorting', label: 'Sorting' },
  { id: 'searching', label: 'Searching' },
  { id: 'graph', label: 'Graph' },
  { id: 'backtracking', label: 'Backtracking' },
  { id: 'esoteric', label: 'Esoteric' },
]

type Theme = 'light' | 'dark'
type GraphMode = 'grid' | 'network'
type GraphWorkMode = 'maze' | 'builder'

let themeFadeTimer: number | undefined
let transitionTimer: number | undefined

const TRANSITION_MS = 180

function transitionDelay(): number {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ? 1
    : TRANSITION_MS
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function App() {
  const [theme, setTheme] = useState<Theme>('dark')
  const [view, setView] = useState<AppView>('home')
  const [category, setCategory] = useState<AlgorithmCategory | null>(null)
  const [algorithmId, setAlgorithmId] = useState('')
  const [activeAlgorithmId, setActiveAlgorithmId] = useState<string | null>(
    null,
  )
  const [renderedAlgorithmId, setRenderedAlgorithmId] = useState<string | null>(
    null,
  )
  const [leavingView, setLeavingView] = useState<
    'scroll' | 'workspace' | null
  >(null)
  const [steps, setSteps] = useState<Step<unknown>[]>([])
  const [sourceCode, setSourceCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [caseType, setCaseType] = useState<InputCaseType>('random')
  const [size, setSize] = useState(DEFAULT_SIZE)
  const [customInput, setCustomInput] = useState('')
  const [customValues, setCustomValues] = useState<number[] | null>(null)
  const [customTargetInput, setCustomTargetInput] = useState('')
  const [customTarget, setCustomTarget] = useState<number | null>(null)
  const [runToken, setRunToken] = useState(0)
  const [searchTarget, setSearchTarget] = useState<number | null>(null)
  const [grid, setGrid] = useState<GridConfig>(() => createGrid(8, 12))
  const [graphMode, setGraphMode] = useState<GraphMode>('grid')
  const [graphWorkMode, setGraphWorkMode] = useState<GraphWorkMode>('maze')
  const [networkGraph, setNetworkGraph] = useState<GraphInput>(() =>
    networkPreset('dijkstra'),
  )
  const [boardSize, setBoardSize] = useState(4)

  const algorithm = getAlgorithmById(renderedAlgorithmId ?? '')
  const runAlgorithm = getAlgorithmById(activeAlgorithmId ?? '')

  useEffect(() => {
    const dark = theme === 'dark'
    document.documentElement.classList.toggle('dark', dark)
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    icon?.setAttribute(
      'href',
      `${import.meta.env.BASE_URL}logo-${dark ? 'dark' : 'light'}.svg`,
    )
  }, [theme])

  useEffect(() => {
    if (!runAlgorithm) return
    if (runAlgorithm.category === 'graph' && graphWorkMode === 'builder') return

    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect -- the run starts from the Pyodide worker, not an event
    setLoading(true)
    setError(null)
    setSteps([])
    setSourceCode('')

    const input =
      runAlgorithm.category === 'graph'
        ? graphMode === 'network'
          ? { ...networkGraph, mode: 'network' }
          : gridToGraph(grid)
        : runAlgorithm.category === 'backtracking'
          ? { n: boardSize }
          : customValues
            ? runAlgorithm.category === 'searching'
              ? { array: customValues, target: customTarget ?? customValues[0] }
              : customValues
            : runAlgorithm.generateInput(caseType, size)

    setSearchTarget(
      isSearchInput(input) && runAlgorithm.category === 'searching'
        ? input.target
        : null,
    )

    runPythonAlgorithm(runAlgorithm.pyPath, input)
      .then((result) => {
        if (cancelled) return
        setSteps(result.steps)
        setSourceCode(result.sourceCode)
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : String(reason))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    runAlgorithm,
    caseType,
    size,
    customValues,
    customTarget,
    runToken,
    grid,
    graphMode,
    graphWorkMode,
    networkGraph,
    boardSize,
  ])

  const player = useStepPlayer(steps, (step) => playStepTone(step.toneValue))
  const currentStep = steps[player.currentIndex]
  const showBars = currentStep ? isSortState(currentStep.state) : false
  const showCells = currentStep
    ? algorithm?.category === 'searching' &&
      isSearchState(currentStep.state) &&
      typeof searchTarget === 'number'
    : false
  const graphBuilder = algorithm?.category === 'graph' && graphWorkMode === 'builder'
  const showGraph = currentStep
    ? algorithm?.category === 'graph' && isGraphState(currentStep.state)
    : false
  const showGrid = graphMode === 'grid' && (showGraph || graphBuilder)
  const showNetwork = graphMode === 'network' && (showGraph || graphBuilder)
  const showBoard = currentStep
    ? algorithm?.category === 'backtracking' && isQueensState(currentStep.state)
    : false
  const statusDot = loading
    ? 'bg-amber-500 dark:bg-amber-400'
    : error
      ? 'bg-rose-600 dark:bg-rose-400'
      : 'bg-emerald-600 dark:bg-emerald-400'
  const statusLabel = loading
    ? 'running python'
    : error
      ? 'trace error'
      : `${pad(steps.length)} steps`

  function applyCustom(values: number[], target?: number) {
    setCustomValues(values)
    setCustomTarget(typeof target === 'number' ? target : null)
  }

  function changeCase(nextCase: InputCaseType) {
    setCaseType(nextCase)
    setCustomInput('')
    setCustomTargetInput('')
    setCustomValues(null)
    setCustomTarget(null)
  }

  function changeSize(nextSize: number) {
    setSize(nextSize)
    setCustomInput('')
    setCustomTargetInput('')
    setCustomValues(null)
    setCustomTarget(null)
  }

  function clearInput() {
    setCustomInput('')
    setCustomTargetInput('')
    setCustomValues(null)
    setCustomTarget(null)
    setCaseType('random')
    setSize(DEFAULT_SIZE)
    setGrid((current) => resetGrid(current))
    setNetworkGraph(emptyNetworkGraph())
    setRunToken((token) => token + 1)
  }

  function changeGrid(next: GridConfig) {
    setGrid(next)
  }

  function changeGridSize(rows: number, cols: number) {
    setGrid(createGrid(rows, cols))
  }

  function mazeGrid() {
    setGrid((current) => generateMaze(clearMaze(current)))
  }

  function scatterGrid() {
    setGrid((current) => generateRandomScatter(clearMaze(current)))
  }

  function terrainGrid() {
    setGrid((current) => generateWeightedTerrain(current))
  }

  function enterBuilder() {
    setGraphWorkMode('builder')
    setSteps([])
    setSourceCode('')
    setError(null)
    setLoading(false)
    player.reset()
  }

  function submitGraph() {
    setGraphWorkMode('maze')
    player.reset()
  }

  function clearGrid() {
    setGrid((current) => clearMaze(current))
    setNetworkGraph(emptyNetworkGraph())
    if (graphWorkMode === 'maze') setRunToken((token) => token + 1)
  }

  function scrollToSection(target: AppView) {
    document
      .getElementById(target)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function beginTransition(target: 'scroll' | 'workspace') {
    window.clearTimeout(transitionTimer)
    setLeavingView(target === 'workspace' ? 'scroll' : 'workspace')
    transitionTimer = window.setTimeout(
      () => setLeavingView(null),
      transitionDelay(),
    )
  }

  function openCategory(nextCategory: AlgorithmCategory) {
    setCategory(nextCategory)
    const first = getAlgorithmsByCategory(nextCategory)[0]?.id ?? ''
    setAlgorithmId(first)
    if (nextCategory === 'backtracking' && first) {
      openAlgorithm(first)
      return
    }
    setView('visualizer')
    scrollToSection('visualizer')
  }

  function choosePillCategory(nextCategory: AlgorithmCategory) {
    setCategory(nextCategory)
    const first = getAlgorithmsByCategory(nextCategory)[0]?.id ?? ''
    setAlgorithmId(first)
    if (nextCategory === 'backtracking' && first) openAlgorithm(first)
  }

  function openAlgorithm(id: string) {
    setAlgorithmId(id)
    setActiveAlgorithmId(id)
    setRenderedAlgorithmId(id)
    beginTransition('workspace')
  }

  function backToPills() {
    setActiveAlgorithmId(null)
    setView('visualizer')
    beginTransition('scroll')
    window.setTimeout(() => scrollToSection('visualizer'), transitionDelay())
  }

  function changeView(nextView: AppView) {
    setActiveAlgorithmId(null)
    setView(nextView)
    beginTransition('scroll')
    window.setTimeout(() => scrollToSection(nextView), transitionDelay())
    if (nextView === 'race') player.pause()
  }

  function toggleTheme() {
    const root = document.documentElement
    const next = theme === 'dark' ? 'light' : 'dark'
    root.classList.add('theme-fade')
    void root.offsetWidth
    root.classList.toggle('dark', next === 'dark')
    setTheme(next)
    window.clearTimeout(themeFadeTimer)
    themeFadeTimer = window.setTimeout(() => {
      root.classList.remove('theme-fade')
    }, 220)
  }

  return (
    <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <Navbar
        view={view}
        onViewChange={changeView}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main
        id="workspace"
        className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-8 sm:px-6 lg:px-8"
      >
        {activeAlgorithmId === null || leavingView === 'scroll' ? (
          <div
            id="home"
            className={`scroll-mt-14 ${
              leavingView === 'scroll' ? 'motion-safe:animate-fade-out' : ''
            }`}
          >
            <HomePage
              onCategory={openCategory}
              onRace={() => changeView('race')}
            />
          </div>
        ) : null}

        {activeAlgorithmId === null || leavingView === 'scroll' ? (
          <section
            id="visualizer"
            aria-label="Algorithm chooser"
            className={`scroll-mt-14 pt-6 pb-4 ${
              leavingView === 'scroll' ? 'motion-safe:animate-fade-out' : ''
            }`}
          >
          <div
            role="group"
            aria-label="Algorithm category"
            className="flex flex-wrap items-center gap-1 border-b border-stone-200 pb-3 dark:border-stone-800"
          >
            <span className="me-2 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
              Category
            </span>
            {CATEGORY_PILLS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={category === item.id}
                onClick={() => choosePillCategory(item.id)}
                className={`rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  category === item.id
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200'
                    : 'border-stone-200 text-stone-600 hover:border-stone-300 dark:border-stone-700 dark:text-stone-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="me-1 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
              Algorithm
            </span>
            {category && category !== 'backtracking' ? (
              <div role="group" aria-label="Algorithms" className="flex flex-1 flex-wrap gap-1">
                {getAlgorithmsByCategory(category).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={algorithmId === entry.id}
                    onClick={() => openAlgorithm(entry.id)}
                    className={`flex flex-col items-start rounded-md border px-2.5 py-1 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      algorithmId === entry.id
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200'
                        : 'border-stone-200 text-stone-600 hover:border-stone-300 dark:border-stone-700 dark:text-stone-400'
                    }`}
                  >
                    <span className="text-[11px] font-medium">{entry.name}</span>
                    <span className="font-mono text-[9px] tabular-nums opacity-70">
                      {entry.timeComplexity.average}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {category === 'backtracking'
                  ? 'N-Queens opens directly — no sub-algorithm to pick.'
                  : 'Pick a category above to see its algorithms.'}
              </p>
            )}
          </div>
          </section>
        ) : null}

        {activeAlgorithmId !== null || leavingView === 'workspace' ? (
          <div
            aria-label="Visualizer workspace"
            className={`flex min-h-[calc(100vh-3.5rem)] flex-col gap-3 py-3 lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden ${
              leavingView === 'workspace'
                ? 'motion-safe:animate-fade-out'
                : 'motion-safe:animate-trace-in'
            }`}
          >
            <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
            <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-2.5 dark:border-stone-800">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={backToPills}
                    className="shrink-0 rounded-md border border-stone-200 px-2 py-1 font-mono text-[10px] text-stone-600 transition-colors duration-150 hover:border-emerald-700 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-stone-700 dark:text-stone-300 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
                  >
                    ← Back
                  </button>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                      {category ?? 'visualizer'} / trace
                    </p>
                    <h1 className="truncate text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-50">
                      {algorithm ? algorithm.name : 'No algorithm selected'}
                    </h1>
                    {algorithm ? (
                      <p className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
                        {algorithm.timeComplexity.average} ·{' '}
                        {algorithm.spaceComplexity}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {category === 'graph' ? (
                    <div
                      role="group"
                      aria-label="Graph work mode"
                      className="flex items-center gap-0.5 rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800"
                    >
                      {(['maze', 'builder'] as GraphWorkMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={graphWorkMode === mode}
                          onClick={() =>
                            mode === 'builder' ? enterBuilder() : submitGraph()
                          }
                          className={`rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                            graphWorkMode === mode
                              ? 'bg-white text-emerald-700 dark:bg-stone-950 dark:text-emerald-300'
                              : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                          }`}
                        >
                          {mode === 'maze' ? 'Maze Mode' : 'Builder Mode'}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {category === 'graph' ? (
                    <div
                      role="group"
                      aria-label="Graph mode"
                      className="flex items-center gap-0.5 rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800"
                    >
                      {(['grid', 'network'] as GraphMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={graphMode === mode}
                          onClick={() => setGraphMode(mode)}
                          className={`rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                            graphMode === mode
                              ? 'bg-white text-emerald-700 dark:bg-stone-950 dark:text-emerald-300'
                              : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                          }`}
                        >
                          {mode === 'grid' ? '2D Grid' : 'Node-Edge Network'}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${statusDot}`}
                  />
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                    {statusLabel}
                  </span>
                </div>
              </header>

              {category === 'graph' && graphWorkMode === 'builder' ? (
                <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-4 py-2 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={submitGraph}
                    className="rounded-md bg-emerald-700 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:bg-emerald-400 dark:text-stone-950 dark:hover:bg-emerald-300"
                  >
                    Submit Grid
                  </button>
                  <button
                    type="button"
                    onClick={clearGrid}
                    className="rounded-md border border-stone-200 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-stone-600 transition-colors hover:border-rose-600 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-stone-700 dark:text-stone-300 dark:hover:border-rose-400 dark:hover:text-rose-400"
                  >
                    Clear Grid
                  </button>
                  <span className="ms-auto font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                    Python runs on submit
                  </span>
                </div>
              ) : null}

              {category === 'sorting' ||
              category === 'searching' ||
              category === 'esoteric' ? (
                <InputControls
                  caseType={caseType}
                  size={size}
                  customInput={customInput}
                  showTarget={category === 'searching'}
                  targetInput={customTargetInput}
                  onCaseChange={changeCase}
                  onSizeChange={changeSize}
                  onCustomInputChange={setCustomInput}
                  onTargetInputChange={setCustomTargetInput}
                  onApplyCustom={applyCustom}
                  onClear={clearInput}
                />
              ) : null}

              {category === 'backtracking' ? (
                <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-4 py-2 dark:border-stone-800">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                    Board
                  </span>
                  <div
                    role="group"
                    aria-label="Board size"
                    className="flex items-center gap-0.5 rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800"
                  >
                    {[4, 5, 6, 7, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={boardSize === n}
                        aria-label={`${n} by ${n} board`}
                        onClick={() => setBoardSize(n)}
                        className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                          boardSize === n
                            ? 'bg-white text-emerald-700 shadow-sm dark:bg-stone-950 dark:text-emerald-300'
                            : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <span className="ms-auto font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
                    {boardSize * boardSize} squares
                  </span>
                </div>
              ) : null}

              <div className="trace-grid relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 sm:p-6">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l border-t border-stone-300 dark:border-stone-700"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-stone-300 dark:border-stone-700"
                />

                {loading ? (
                  <div
                    key={`${algorithmId}-loading`}
                    role="status"
                    className="flex flex-col items-center gap-3 motion-safe:animate-trace-in"
                  >
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      {[0, 1, 2].map((index) => (
                        <span
                          key={index}
                          className="h-1.5 w-1.5 rounded-full bg-emerald-600 motion-safe:animate-pulse dark:bg-emerald-400"
                          style={{ animationDelay: `${index * 140}ms` }}
                        />
                      ))}
                    </div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                      Running Python
                    </p>
                  </div>
                ) : error ? (
                  <div
                    key={`${algorithmId}-error`}
                    className="w-full max-w-2xl motion-safe:animate-trace-in"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-rose-600 dark:text-rose-400">
                      Trace error
                    </p>
                    <p className="mt-3 text-lg font-medium text-stone-900 dark:text-stone-100">
                      {algorithm
                        ? `Could not run ${algorithm.name}.`
                        : 'Could not run the algorithm.'}
                    </p>
                    <p className="mt-3 break-words rounded-md border border-stone-200 bg-stone-50 p-3 font-mono text-[11px] leading-relaxed text-stone-600 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-400">
                      {error}
                    </p>
                    <p className="mt-3 text-xs text-stone-500 dark:text-stone-400">
                      The Python file for this algorithm may not be available
                      yet.
                    </p>
                  </div>
                ) : currentStep || graphBuilder ? (
                  <div
                    key={`${algorithmId}-trace`}
                    className={`flex h-full min-h-0 w-full flex-col motion-safe:animate-trace-in ${
                      showBars || showCells || showGrid || showNetwork || showBoard
                        ? ''
                        : 'max-w-2xl'
                    }`}
                    aria-live="polite"
                  >
                    {showBars ? (
                      <div className="min-h-0 flex-1 overflow-hidden">
                        <BarsView step={currentStep as Step<SortState>} />
                      </div>
                    ) : null}
                    {showCells ? (
                      <div className="min-h-0 flex-1 overflow-hidden">
                        <CellsView
                          step={currentStep as Step<number[]>}
                          target={searchTarget as number}
                        />
                      </div>
                    ) : null}
                    {showGrid ? (
                      <div className="min-h-0 flex-1 overflow-hidden">
                        <GridView
                          grid={grid}
                          step={currentStep as Step<GraphState>}
                          readOnly={graphWorkMode === 'maze'}
                          onGridChange={changeGrid}
                          onGenerateMaze={mazeGrid}
                          onGenerateScatter={scatterGrid}
                          onGenerateTerrain={terrainGrid}
                          onClear={clearGrid}
                          onGridSizeChange={changeGridSize}
                        />
                      </div>
                    ) : null}
                    {showNetwork ? (
                      <div className="min-h-0 flex-1 overflow-hidden">
                        <NetworkView
                          graph={networkGraph}
                          step={currentStep as Step<GraphState>}
                          readOnly={graphWorkMode === 'maze'}
                          onGraphChange={setNetworkGraph}
                        />
                      </div>
                    ) : null}
                    {showBoard ? (
                      <div className="min-h-0 flex-1 overflow-hidden">
                        <BoardView
                          step={currentStep as Step<QueensState>}
                          n={boardSize}
                        />
                      </div>
                    ) : null}

                    {currentStep ? (
                      <>
                        <div className="mt-3 flex shrink-0 items-end justify-between border-b border-stone-200 pb-2 dark:border-stone-800">
                          <div className="flex items-end gap-3">
                            <span className="font-mono text-3xl font-medium leading-none tracking-tight text-stone-900 tabular-nums dark:text-stone-50">
                              {pad(player.currentIndex + 1)}
                            </span>
                            <span className="pb-0.5 font-mono text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
                              / {pad(steps.length)}
                            </span>
                          </div>
                          <span className="pb-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                            Step readout
                          </span>
                        </div>

                        <p className="mt-2 shrink-0 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                          {currentStep.note || 'Ready.'}
                        </p>
                      </>
                    ) : null}
                  </div>
                ) : (
                  <div
                    key={`${algorithmId}-empty`}
                    className="flex flex-col items-center gap-2 text-center motion-safe:animate-trace-in"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                      No trace
                    </p>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      {category
                        ? 'Select an algorithm to record a trace.'
                        : 'Choose a category above to start a trace.'}
                    </p>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-stone-200 px-4 py-2 dark:border-stone-800">
                <PlaybackBar
                  currentIndex={player.currentIndex}
                  totalSteps={steps.length}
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

            <div className="flex min-h-0 min-w-0 flex-col gap-3">
              <ComplexityPanel
                algorithm={algorithm}
                stepCount={steps.length}
                counters={currentStep?.counters}
                category={category ?? undefined}
              />
              <PseudocodePanel
                sourceCode={sourceCode}
                pseudocode={algorithm?.pseudocode}
                pseudoLine={currentStep?.pseudoLine}
                pyPath={algorithm?.pyPath}
              />
            </div>
            </div>
          </div>
          ) : null}

        {activeAlgorithmId === null || leavingView === 'scroll' ? (
          <section
            id="race"
            aria-label="Race workspace"
            className={`scroll-mt-14 pt-6 pb-4 ${
              leavingView === 'scroll' ? 'motion-safe:animate-fade-out' : ''
            }`}
          >
            <RacePage />
          </section>
        ) : null}
      </main>
    </div>
  )
}

export default App
