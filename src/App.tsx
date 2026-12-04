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

let themeFadeTimer: number | undefined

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
  const [networkGraph, setNetworkGraph] = useState<GraphInput>(() =>
    networkPreset('dijkstra'),
  )
  const [boardSize, setBoardSize] = useState(4)

  const algorithm = getAlgorithmById(activeAlgorithmId ?? '')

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
    if (!algorithm) return

    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect -- the run starts from the Pyodide worker, not an event
    setLoading(true)
    setError(null)
    setSteps([])
    setSourceCode('')

    const input =
      algorithm.category === 'graph'
        ? graphMode === 'network'
          ? { ...networkGraph, mode: 'network' }
          : gridToGraph(grid)
        : algorithm.category === 'backtracking'
          ? { n: boardSize }
          : customValues
            ? algorithm.category === 'searching'
              ? { array: customValues, target: customTarget ?? customValues[0] }
              : customValues
            : algorithm.generateInput(caseType, size)

    setSearchTarget(
      isSearchInput(input) && algorithm.category === 'searching'
        ? input.target
        : null,
    )

    runPythonAlgorithm(algorithm.pyPath, input)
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
    algorithm,
    caseType,
    size,
    customValues,
    customTarget,
    runToken,
    grid,
    graphMode,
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
  const showGraph = currentStep
    ? algorithm?.category === 'graph' && isGraphState(currentStep.state)
    : false
  const showGrid = showGraph && graphMode === 'grid'
  const showNetwork = showGraph && graphMode === 'network'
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

  function terrainGrid() {
    setGrid((current) => generateWeightedTerrain(current))
  }

  function clearGrid() {
    setGrid((current) => clearMaze(current))
    setRunToken((token) => token + 1)
  }

  function scrollToSection(target: AppView) {
    document
      .getElementById(target)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function openCategory(nextCategory: AlgorithmCategory) {
    setCategory(nextCategory)
    const first = getAlgorithmsByCategory(nextCategory)[0]?.id ?? ''
    setAlgorithmId(first)
    if (nextCategory === 'backtracking' && first) {
      setActiveAlgorithmId(first)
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
  }

  function backToPills() {
    setActiveAlgorithmId(null)
    setView('visualizer')
    window.setTimeout(() => scrollToSection('visualizer'), 0)
  }

  function changeView(nextView: AppView) {
    setActiveAlgorithmId(null)
    setView(nextView)
    window.setTimeout(() => scrollToSection(nextView), 0)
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
        <div
          id="home"
          className="scroll-mt-14"
          hidden={Boolean(activeAlgorithmId)}
        >
          <HomePage
            onCategory={openCategory}
            onRace={() => changeView('race')}
          />
        </div>

        <section
          id="visualizer"
          aria-label="Algorithm chooser"
          hidden={Boolean(activeAlgorithmId)}
          className="scroll-mt-14 pt-6 pb-4"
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

        {activeAlgorithmId ? (
          <div
            aria-label="Visualizer workspace"
            className="flex min-h-[calc(100vh-3.5rem)] flex-col gap-4 py-4 motion-safe:animate-page-in"
          >
            <button
              type="button"
              onClick={backToPills}
              className="self-start rounded-md border border-stone-200 px-2.5 py-1.5 font-mono text-[11px] text-stone-600 transition-colors duration-150 hover:border-emerald-700 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-stone-700 dark:text-stone-300 dark:hover:border-emerald-400 dark:hover:text-emerald-300"
            >
              ← Back to Algorithm Pills
            </button>

            <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 px-5 py-4 dark:border-stone-800">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                    {category ?? 'visualizer'} / trace
                  </p>
                  <h1 className="mt-1 truncate text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
                    {algorithm ? algorithm.name : 'No algorithm selected'}
                  </h1>
                  {algorithm ? (
                    <p className="mt-1 font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
                      {algorithm.timeComplexity.average} ·{' '}
                      {algorithm.spaceComplexity}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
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
                <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-4 py-2.5 dark:border-stone-800">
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

              <div className="trace-grid relative flex flex-1 items-center justify-center p-6 sm:p-10">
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
                ) : currentStep ? (
                  <div
                    key={`${algorithmId}-trace`}
                    className={`w-full motion-safe:animate-trace-in ${
                      showBars || showCells || showGrid || showNetwork || showBoard
                        ? 'max-w-5xl'
                        : 'max-w-2xl'
                    }`}
                    aria-live="polite"
                  >
                    {showBars ? (
                      <div className="mb-6">
                        <BarsView step={currentStep as Step<SortState>} />
                      </div>
                    ) : null}
                    {showCells ? (
                      <div className="mb-6">
                        <CellsView
                          step={currentStep as Step<number[]>}
                          target={searchTarget as number}
                        />
                      </div>
                    ) : null}
                    {showGrid ? (
                      <div className="mb-6">
                        <GridView
                          grid={grid}
                          step={currentStep as Step<GraphState>}
                          onGridChange={changeGrid}
                          onGenerateMaze={mazeGrid}
                          onGenerateTerrain={terrainGrid}
                          onClear={clearGrid}
                          onGridSizeChange={changeGridSize}
                        />
                      </div>
                    ) : null}
                    {showNetwork ? (
                      <div className="mb-6">
                        <NetworkView
                          graph={networkGraph}
                          step={currentStep as Step<GraphState>}
                          onGraphChange={setNetworkGraph}
                        />
                      </div>
                    ) : null}
                    {showBoard ? (
                      <div className="mb-6">
                        <BoardView
                          step={currentStep as Step<QueensState>}
                          n={boardSize}
                        />
                      </div>
                    ) : null}

                    <div className="flex items-end justify-between border-b border-stone-200 pb-3 dark:border-stone-800">
                      <div className="flex items-end gap-3">
                        <span className="font-mono text-5xl font-medium leading-none tracking-tight text-stone-900 tabular-nums dark:text-stone-50">
                          {pad(player.currentIndex + 1)}
                        </span>
                        <span className="pb-1 font-mono text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
                          / {pad(steps.length)}
                        </span>
                      </div>
                      <span className="pb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
                        Step readout
                      </span>
                    </div>

                    <p className="mt-4 text-base leading-relaxed text-stone-700 dark:text-stone-300">
                      {currentStep.note || 'Ready.'}
                    </p>

                    <dl className="mt-6 grid grid-cols-3 divide-x divide-stone-200 border-y border-stone-200 py-3 dark:divide-stone-800 dark:border-stone-800">
                      {[
                        ['Comparisons', currentStep.counters.comparisons],
                        ['Writes', currentStep.counters.writes],
                        ['Visited', currentStep.counters.visited],
                      ].map(([label, value], index) => (
                        <div
                          key={label}
                          className={`px-4 ${index === 0 ? 'pl-0' : ''}`}
                        >
                          <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-stone-500 dark:text-stone-400">
                            {label}
                          </dt>
                          <dd className="mt-1 font-mono text-lg tabular-nums text-stone-900 dark:text-stone-100">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    {algorithm ? (
                      <p className="mt-4 truncate font-mono text-[10px] text-stone-500 dark:text-stone-400">
                        {algorithm.pyPath}
                      </p>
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

              <div className="border-t border-stone-200 px-4 py-3 dark:border-stone-800">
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

          <div className="grid min-w-0 gap-4 md:grid-cols-2">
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

            <div className="hidden items-center justify-center gap-1.5 border-t border-stone-200 pt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-stone-400 md:col-span-2 md:flex dark:border-stone-800 dark:text-stone-600">
              <span aria-hidden="true" className="inline-block size-1 rounded-full bg-emerald-500/60" />
              live inspection
            </div>
          </div>
          </div>
          ) : null}

        <section
          id="race"
          aria-label="Race workspace"
          hidden={Boolean(activeAlgorithmId)}
          className="scroll-mt-14 pt-6 pb-4"
        >
          <RacePage />
        </section>
      </main>
    </div>
  )
}

export default App
