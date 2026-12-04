import { useState } from 'react'
import type { AlgorithmCategory } from '../core/types'
import { getAlgorithmsByCategory } from '../data/registry'

interface HomePageProps {
  onCategory: (category: AlgorithmCategory) => void
  onRace: () => void
}

const CARDS: {
  id: AlgorithmCategory
  title: string
  description: string
}[] = [
  {
    id: 'sorting',
    title: 'Sorting',
    description: 'Watch comparisons, swaps, and recursion order a bar array.',
  },
  {
    id: 'searching',
    title: 'Searching',
    description: 'Trace probes and shrinking windows over an indexed array.',
  },
  {
    id: 'graph',
    title: 'Graph / Pathfinding',
    description: 'Draw walls, weights, and nodes to watch shortest paths form.',
  },
  {
    id: 'backtracking',
    title: 'Backtracking — N-Queens',
    description: 'Place queens on a chessboard and watch dead ends unwind.',
  },
  {
    id: 'esoteric',
    title: 'Esoteric',
    description: 'Delightfully unreasonable sorts, from bogo to capitalism.',
  },
]

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-stone-900'

export function HomePage({ onCategory, onRace }: HomePageProps) {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <section
      aria-label="Categories"
      className="relative flex min-h-[calc(100vh-3.5rem)] w-full flex-col justify-center overflow-hidden py-8 sm:py-12"
    >
      <div
        aria-hidden="true"
        data-hovered={hovered ?? 'none'}
        className={`pointer-events-none absolute inset-0 transition-[opacity,background-size] duration-200 ease-out motion-reduce:transition-none [background-image:radial-gradient(circle,rgb(16_185_129_/_0.45)_1.5px,transparent_1.5px)] ${
          hovered
            ? 'opacity-90 [background-size:24px_24px]'
            : 'opacity-20 [background-size:28px_28px]'
        }`}
      />

      <div className="relative z-10 mx-auto w-full max-w-4xl text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
          SteπAlgo / Index
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
          Choose a workspace
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm italic leading-relaxed text-emerald-700 dark:text-emerald-300">
          Algorithms here go step by step.
        </p>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          Every trace is recorded by real Python running in your browser. Pick a
          family to open its full-screen workspace.
        </p>
      </div>

      <div className="relative z-10 mx-auto mt-12 grid w-full max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card, index) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onCategory(card.id)}
            onMouseEnter={() => setHovered(card.id)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(card.id)}
            onBlur={() => setHovered(null)}
            className={`group flex min-h-40 flex-col rounded-lg border border-stone-200 bg-white p-5 text-left transition-colors duration-150 hover:border-emerald-700 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-emerald-400 ${focusRing}`}
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-[10px] tabular-nums text-stone-400 dark:text-stone-500">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                {String(getAlgorithmsByCategory(card.id).length).padStart(2, '0')}
              </span>
            </div>
            <h2 className="mt-4 text-base font-semibold tracking-tight text-stone-900 dark:text-stone-50">
              {card.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              {card.description}
            </p>
            <span
              aria-hidden="true"
              className="mt-auto pt-4 font-mono text-[11px] text-emerald-700 transition-transform duration-150 group-hover:translate-x-1 dark:text-emerald-400"
            >
              Open workspace →
            </span>
          </button>
        ))}

        <button
          type="button"
          onClick={onRace}
          onMouseEnter={() => setHovered('race')}
          onMouseLeave={() => setHovered(null)}
          onFocus={() => setHovered('race')}
          onBlur={() => setHovered(null)}
          className={`group flex min-h-40 flex-col rounded-lg border border-stone-200 bg-white p-5 text-left transition-colors duration-150 hover:border-emerald-700 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-emerald-400 ${focusRing}`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono text-[10px] tabular-nums text-stone-400 dark:text-stone-500">
              06
            </span>
            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
              03
            </span>
          </div>
          <h2 className="mt-4 text-base font-semibold tracking-tight text-stone-900 dark:text-stone-50">
            Race Mode
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            Pit two algorithms from the same category against one shared input.
          </p>
          <span
            aria-hidden="true"
            className="mt-auto pt-4 font-mono text-[11px] text-emerald-700 transition-transform duration-150 group-hover:translate-x-1 dark:text-emerald-400"
          >
            Open workspace →
          </span>
        </button>
      </div>
    </section>
  )
}
