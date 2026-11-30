import { useState } from 'react'
import type { AlgorithmCategory } from '../core/types'
import { getAlgorithmsByCategory } from '../data/registry'
import { CategoryGlyphIcon } from './CategoryIcon'
import { categoryGlyph } from './categoryGlyph'

interface AlgorithmPickerProps {
  category: AlgorithmCategory
  onCategoryChange: (category: AlgorithmCategory) => void
  algorithmId: string
  onAlgorithmChange: (id: string) => void
}

const CATEGORIES: { id: AlgorithmCategory; label: string }[] = [
  { id: 'sorting', label: 'Sorting' },
  { id: 'searching', label: 'Searching' },
  { id: 'graph', label: 'Graph' },
  { id: 'backtracking', label: 'Backtracking' },
  { id: 'esoteric', label: 'Esoteric' },
]

export function AlgorithmPicker({
  category,
  onCategoryChange,
  algorithmId,
  onAlgorithmChange,
}: AlgorithmPickerProps) {
  const algorithms = getAlgorithmsByCategory(category)
  const [seen, setSeen] = useState({ category, list: algorithms })
  if (seen.category !== category) setSeen({ category, list: algorithms })
  const shown = seen.category === category ? seen.list : algorithms

  function selectCategory(nextCategory: AlgorithmCategory) {
    if (nextCategory === category) return

    const nextAlgorithms = getAlgorithmsByCategory(nextCategory)
    if (!nextAlgorithms.some((algorithm) => algorithm.id === algorithmId)) {
      const first = nextAlgorithms[0]
      if (first) onAlgorithmChange(first.id)
    }
    onCategoryChange(nextCategory)
  }

  return (
    <section
      aria-label="Algorithm picker"
      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="border-b border-slate-200 px-4 pb-3 pt-4 dark:border-slate-800">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Algorithms
        </h2>
        <div
          role="tablist"
          aria-label="Algorithm categories"
          className="flex flex-col gap-1"
        >
          {CATEGORIES.map((item, index) => {
            const selected = item.id === category
            const count = getAlgorithmsByCategory(item.id).length
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => selectCategory(item.id)}
                className={`motion-safe:animate-slide-in group flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-[0.99] dark:focus-visible:ring-offset-slate-900 ${
                  selected
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 dark:bg-blue-500'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
                style={{ animationDelay: `${index * 40}ms` }}
              >
                <CategoryGlyphIcon
                  glyph={categoryGlyph(item.id)}
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                    selected ? '' : 'group-hover:scale-110'
                  }`}
                />
                <span className="flex-1 truncate">{item.label}</span>
                <span
                  className={`rounded-full px-1.5 font-mono text-[10px] tabular-nums ${
                    selected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <ul className="max-h-80 space-y-1 overflow-y-auto p-2 lg:max-h-none">
        {shown.map((algorithm, index) => {
          const selected = algorithm.id === algorithmId
          return (
            <li key={algorithm.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onAlgorithmChange(algorithm.id)}
                className={`motion-safe:animate-slide-in group relative w-full rounded-lg px-3 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  selected
                    ? 'bg-blue-50 dark:bg-blue-950/70'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
                style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-1.5 left-0 w-0.5 rounded-full transition-all duration-200 ${
                    selected
                      ? 'bg-blue-600 dark:bg-blue-400'
                      : 'bg-transparent group-hover:bg-slate-300 dark:group-hover:bg-slate-600'
                  }`}
                />
                <span
                  className={`block truncate text-sm ${
                    selected
                      ? 'font-semibold text-blue-800 dark:text-blue-200'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {algorithm.name}
                </span>
                <span
                  className={`mt-0.5 block truncate font-mono text-[10px] tabular-nums ${
                    selected
                      ? 'text-blue-600/80 dark:text-blue-300/80'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {algorithm.timeComplexity.average}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
