import type { AlgorithmMeta } from '../data/registry'
import { useMemo, useState } from 'react'
import type { AlgorithmCategory, InputCaseType, Step } from '../core/types'
import { getAlgorithmById } from '../data/registry'
import { buildDemoGraph } from '../core/demoGraph'
import {
  buildGraphPreview,
  buildQueensPreview,
  buildSearchPreview,
  buildSortPreview,
} from '../core/previewRun'
import { useStepPlayer } from '../core/useStepPlayer'
import { AlgorithmPicker } from './AlgorithmPicker'
import { ComplexityPanel } from './ComplexityPanel'
import { CountersPanel } from './CountersPanel'
import { InputControls } from './InputControls'
import { PlaybackBar } from './PlaybackBar'
import { Visualizer } from './Visualizer'

const LINE_OFFSET = 100

function previewLine(pseudoLine: number | undefined): number | undefined {
  return pseudoLine === undefined ? undefined : pseudoLine - LINE_OFFSET
}
function PreviewBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-900">
      <span className="h-1 w-1 rounded-full bg-amber-500 dark:bg-amber-400" />
      preview
    </span>
  )
}

interface VisualizerPageProps {
  category: AlgorithmCategory
  onCategoryChange: (category: AlgorithmCategory) => void
  algorithmId: string
  onAlgorithmChange: (id: string) => void
}

function buildPreviewSteps(
  category: AlgorithmCategory,
  algorithm: AlgorithmMeta<unknown> | undefined,
  caseType: InputCaseType,
  size: number,
  seed: number,
  nodes: number,
): Step<number[]>[] {
  if (!algorithm) return []
  if (category === 'graph') {
    return buildGraphPreview(buildDemoGraph(seed + 7, nodes).graph)
  }
  if (category === 'backtracking') {
    return buildQueensPreview(Math.round(size / 4) + 2)
  }

  const generated = algorithm.generateInput(caseType, size)
  const values = Array.isArray(generated) ? (generated as number[]) : []
  const search = generated as { array?: number[]; target?: number }

  if (category === 'searching') {
    const array = [...(search.array ?? values)].sort((a, b) => a - b)
    const target = search.target ?? array[Math.floor(array.length / 2)] ?? 0
    return buildSearchPreview({ values: array, target, algorithmId: algorithm.id })
  }

  return buildSortPreview({ algorithmId: algorithm.id, values, caseType })
}

export function VisualizerPage({
  category,
  onCategoryChange,
  algorithmId,
  onAlgorithmChange,
}: VisualizerPageProps) {
  const [caseType, setCaseType] = useState<InputCaseType>('random')
  const [size, setSize] = useState(16)
  const [seed, setSeed] = useState(1)

  const algorithm = getAlgorithmById(algorithmId)
  const nodes = Math.max(6, Math.round(size / 2))
  const graph = useMemo(() => buildDemoGraph(seed + 7, nodes).graph, [nodes, seed])
  const steps = useMemo(
    () => buildPreviewSteps(category, algorithm, caseType, size, seed, nodes),
    [algorithm, caseType, category, nodes, seed, size],
  )

  const player = useStepPlayer<number[]>(steps)
  const current = steps[player.currentIndex]
  const counters = useMemo(() => steps.map((step) => step.counters), [steps])
  const finished = steps.length > 0 && player.currentIndex === steps.length - 1

  return (
    <div className="grid gap-4 lg:grid-cols-[232px_minmax(0,1fr)_272px] xl:grid-cols-[248px_minmax(0,1fr)_292px]">
      <AlgorithmPicker
        category={category}
        onCategoryChange={onCategoryChange}
        algorithmId={algorithmId}
        onAlgorithmChange={onAlgorithmChange}
      />

      <div className="flex min-w-0 flex-col gap-3">
        <InputControls
          category={category}
          caseType={caseType}
          onCaseChange={setCaseType}
          size={size}
          onSizeChange={setSize}
          graph={graph}
          onRegenerate={() => setSeed((value) => value + 1)}
          onClear={() => {
            setCaseType('random')
            setSize(16)
            setSeed(1)
          }}
        />

        <section
          aria-label="Visualizer workspace"
          className="flex min-h-[540px] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
            <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {algorithm ? algorithm.name : 'Choose an algorithm'}
            </h1>
            {algorithm ? <PreviewBadge /> : null}
            <span className="ml-auto font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {algorithm
                ? `${algorithm.timeComplexity.average} · ${algorithm.spaceComplexity}`
                : ''}
            </span>
          </header>

          <Visualizer
            category={category}
            steps={steps}
            index={player.currentIndex}
            finished={finished}
          />

          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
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
        </section>
      </div>

      <aside className="flex flex-col gap-4">
        <CountersPanel
          counters={counters}
          note={current?.note ?? ''}
          pseudoLine={current?.pseudoLine}
        />
        <ComplexityPanel
          name={algorithm ? algorithm.name : ''}
          note={algorithm ? algorithm.lectureNote : ''}
          pseudocode={algorithm ? algorithm.pseudocode : []}
          activeLine={previewLine(current?.pseudoLine)}
          rows={
            algorithm
              ? [
                  { label: 'Best', value: algorithm.timeComplexity.best },
                  { label: 'Average', value: algorithm.timeComplexity.average },
                  { label: 'Worst', value: algorithm.timeComplexity.worst },
                  { label: 'Space', value: algorithm.spaceComplexity },
                ]
              : []
          }
        />
      </aside>
    </div>
  )
}
