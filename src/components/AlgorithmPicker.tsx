import type { AlgorithmCategory } from '../core/types'
import { getAlgorithmsByCategory } from '../data/registry'

interface AlgorithmPickerProps {
  category: AlgorithmCategory
  algorithmId: string
  onCategoryChange: (category: AlgorithmCategory) => void
  onAlgorithmChange: (id: string) => void
}

const CATEGORIES: { id: AlgorithmCategory; label: string }[] = [
  { id: 'sorting', label: 'Sorting' },
  { id: 'searching', label: 'Searching' },
  { id: 'graph', label: 'Graph' },
  { id: 'backtracking', label: 'Backtracking' },
  { id: 'esoteric', label: 'Esoteric' },
]

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-stone-900'

export function AlgorithmPicker({
  category,
  algorithmId,
  onCategoryChange,
  onAlgorithmChange,
}: AlgorithmPickerProps) {
  const algorithms = getAlgorithmsByCategory(category)

  return (
    <aside
      aria-label="Algorithm picker"
      className="flex flex-col rounded-lg border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900/60"
    >
      <div className="flex items-baseline justify-between px-1">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
          Category
        </h2>
        <span
          aria-hidden="true"
          className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400"
        >
          {String(CATEGORIES.length).padStart(2, '0')}
        </span>
      </div>

      <div
        role="group"
        aria-label="Algorithm category"
        className="mt-2 flex flex-col gap-0.5"
      >
        {CATEGORIES.map((item) => {
          const selected = item.id === category
          const count = getAlgorithmsByCategory(item.id).length
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onCategoryChange(item.id)}
              className={`flex items-center justify-between border-l-2 px-2 py-1.5 text-left text-xs font-medium transition-colors duration-150 ${focusRing} ${
                selected
                  ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-400/5 dark:text-emerald-200'
                  : 'border-transparent text-stone-600 hover:bg-stone-100 hover:text-stone-950 dark:text-stone-400 dark:hover:bg-stone-800/70 dark:hover:text-stone-100'
              }`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400"
              >
                {String(count).padStart(2, '0')}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex items-baseline justify-between border-t border-stone-200 pt-4 dark:border-stone-800">
        <h2 className="px-1 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
          Algorithms
        </h2>
        <span
          aria-hidden="true"
          className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400"
        >
          {String(algorithms.length).padStart(2, '0')}
        </span>
      </div>

      <div className="mt-2 flex max-h-[21rem] flex-col overflow-y-auto pr-1 lg:max-h-[27rem]">
        {algorithms.map((algorithm, index) => {
          const selected = algorithm.id === algorithmId
          return (
            <button
              key={algorithm.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onAlgorithmChange(algorithm.id)}
              className={`flex items-center gap-2 border-l-2 py-2 pl-2 pr-1 text-left text-sm transition-colors duration-150 ${focusRing} ${
                selected
                  ? 'border-emerald-700 bg-emerald-50/70 font-medium text-emerald-950 dark:border-emerald-400 dark:bg-emerald-400/5 dark:text-emerald-100'
                  : 'border-transparent text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800/70'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-5 shrink-0 font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1 truncate">{algorithm.name}</span>
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
                {algorithm.timeComplexity.average}
              </span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
