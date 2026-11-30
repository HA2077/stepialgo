import { useMemo } from 'react'
import type {
  AlgorithmCategory,
  GraphInput,
  InputCaseType,
} from '../core/types'

const CASES: { id: InputCaseType; label: string }[] = [
  { id: 'random', label: 'Random' },
  { id: 'best', label: 'Best' },
  { id: 'worst', label: 'Worst' },
]

interface InputControlsProps {
  category: AlgorithmCategory
  caseType: InputCaseType
  onCaseChange: (caseType: InputCaseType) => void
  size: number
  onSizeChange: (size: number) => void
  graph: GraphInput
  onRegenerate: () => void
  onClear: () => void
}

export function InputControls({
  category,
  caseType,
  onCaseChange,
  size,
  onSizeChange,
  graph,
  onRegenerate,
  onClear,
}: InputControlsProps) {
  const isGraph = category === 'graph'
  const isSearch = category === 'searching'
  const sizeLabel = isGraph ? 'Nodes' : isSearch ? 'Array size' : 'Bars'

  const summary = useMemo(() => {
    if (isGraph) return `${graph.nodes.length} nodes · ${graph.edges.length} edges`
    return `${size} values · ${caseType}`
  }, [caseType, graph.edges.length, graph.nodes.length, isGraph, size])

  return (
    <section
      aria-label="Input controls"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
    >
      <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        Input
      </span>

      <div
        role="group"
        aria-label="Input case"
        className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800"
      >
        {CASES.map((item) => {
          const active = item.id === caseType
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => onCaseChange(item.id)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                active
                  ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="input-size" className="sr-only">
          {sizeLabel}
        </label>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {sizeLabel}
        </span>
        <input
          id="input-size"
          type="range"
          min={8}
          max={32}
          step={4}
          value={size}
          onChange={(event) => onSizeChange(Number(event.target.value))}
          className="h-1.5 w-24 cursor-pointer rounded-full bg-slate-200 accent-blue-600 dark:bg-slate-700 dark:accent-blue-400"
        />
        <output className="w-6 font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300">
          {size}
        </output>
      </div>

      <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
        {summary}
      </span>

      <div className="flex items-center gap-1 sm:ml-auto">
        <button
          type="button"
          onClick={onRegenerate}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
            <path d="M21 12a9 9 0 1 1-3.2-6.9" />
            <path d="M21 4v5h-5" />
          </svg>
          Shuffle
        </button>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
            <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
          </svg>
          Clear
        </button>
      </div>
    </section>
  )
}
