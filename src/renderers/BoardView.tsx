import { useLayoutEffect, useRef, useState } from 'react'
import type { QueensState, Step } from '../core/types'

export interface BoardViewProps {
  step?: Step<QueensState>
  n?: number
}

type CellState =
  | 'light'
  | 'dark'
  | 'queen'
  | 'candidate'
  | 'candidate-queen'
  | 'threatened'
  | 'removed'
  | 'solved'

const CELL_STYLES: Record<CellState, string> = {
  light: 'bg-stone-100 dark:bg-stone-800',
  dark: 'bg-stone-200 dark:bg-stone-700',
  queen: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950',
  candidate:
    'bg-blue-200 ring-2 ring-blue-600 ring-inset dark:bg-blue-900/60 dark:ring-blue-400',
  'candidate-queen':
    'bg-emerald-600 text-white ring-2 ring-blue-600 ring-inset dark:bg-emerald-500 dark:text-stone-950 dark:ring-blue-400',
  threatened: 'bg-rose-100 dark:bg-rose-500/20',
  removed:
    'bg-rose-300 ring-2 ring-rose-600 ring-inset dark:bg-rose-500/40 dark:ring-rose-400',
  solved:
    'bg-emerald-400 ring-2 ring-emerald-700 ring-inset dark:bg-emerald-600 dark:ring-emerald-300',
}

const MIN_SQUARE = 28
const GAP = 2
const INSET = 8

function toSet(values?: number[]): Set<number> {
  return new Set(values ?? [])
}

function QueenGlyph({ solved }: { solved: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`h-[62%] w-[62%] ${solved ? 'text-stone-900 dark:text-stone-950' : 'text-current'}`}
    >
      <path d="M5 20h14v2H5zM4.5 8.4l2.9 2 2.4-4.3L12 9.4l2.2-3.3 2.4 4.3 2.9-2-1.4 8H5.9z" />
      <circle cx="4.6" cy="6.6" r="1.5" />
      <circle cx="12" cy="4.6" r="1.5" />
      <circle cx="19.4" cy="6.6" r="1.5" />
    </svg>
  )
}

function squareLabel(state: CellState, row: number, col: number): string {
  const position = `row ${row + 1}, column ${col + 1}`

  switch (state) {
    case 'solved':
      return `Solved queen, ${position}`
    case 'queen':
      return `Queen, ${position}`
    case 'candidate-queen':
      return `Queen, candidate square, ${position}`
    case 'candidate':
      return `Candidate square, ${position}`
    case 'removed':
      return `Removed queen, ${position}`
    case 'threatened':
      return `Threatened square, ${position}`
    default:
      return `Empty square, ${position}`
  }
}

export function BoardView({ step, n }: BoardViewProps) {
  const size = step?.state.n ?? n ?? 0
  const queens = step?.state.queens ?? []
  const containerRef = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const element = containerRef.current
    if (!element) return

    const measure = () =>
      setRoom({ width: element.clientWidth, height: element.clientHeight })
    measure()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [size])

  if (size <= 0) {
    return (
      <p className="rounded-md border border-stone-200 bg-stone-50 px-3 py-4 text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-950/40 dark:text-stone-400">
        Choose a board size to start.
      </p>
    )
  }

  const active = toSet(step?.highlights.active)
  const threatened = toSet(step?.highlights.visited)
  const removed = toSet(step?.highlights.swap)
  const solved = toSet(step?.highlights.path)
  const settled = solved.size === size

  const spacing = INSET * 2 + GAP * (size - 1)
  const available = Math.min(room.width, room.height) - spacing
  const square = room.width > 0 ? Math.max(MIN_SQUARE, Math.floor(available / size)) : 0

  const cells = Array.from({ length: size * size }, (_, index) => {
    const row = Math.floor(index / size)
    const col = index % size
    const hasQueen = queens[row] === col

    let state: CellState
    if (hasQueen && settled) state = 'solved'
    else if (removed.has(index)) state = 'removed'
    else if (hasQueen && active.has(index)) state = 'candidate-queen'
    else if (hasQueen) state = 'queen'
    else if (active.has(index)) state = 'candidate'
    else if (threatened.has(index)) state = 'threatened'
    else state = (row + col) % 2 === 0 ? 'light' : 'dark'

    return (
      <div
        key={index}
        data-cell-index={index}
        data-state={state}
        role="img"
        aria-label={squareLabel(state, row, col)}
        className={`flex items-center justify-center rounded-[3px] text-base leading-none ${CELL_STYLES[state]}`}
        style={square > 0 ? { width: square, height: square } : undefined}
      >
        {state === 'queen' || state === 'solved' || state === 'candidate-queen' ? (
          <QueenGlyph solved={state === 'solved'} />
        ) : null}
        {state === 'removed' ? '✕' : null}
      </div>
    )
  })

  const placed = queens.filter((col) => col >= 0).length

  return (
    <section className="flex h-full min-h-0 w-full min-w-0 flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
          {size} × {size} board
        </p>
        <p className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
          {placed} of {size} queens placed
        </p>
      </div>

      <div ref={containerRef} className="min-h-0 min-w-0 flex-1 overflow-auto">
        <div
          role="group"
          aria-label="N-Queens board"
          className="mx-auto grid w-max gap-[2px] rounded-md p-2"
          style={{ gridTemplateColumns: `repeat(${size}, ${square || MIN_SQUARE}px)` }}
        >
          {cells}
        </div>
      </div>

      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500 dark:text-stone-400">
        <li className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-emerald-600 dark:bg-emerald-500"
          />
          queen
        </li>
        <li className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-blue-500"
          />
          candidate
        </li>
        <li className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-rose-400"
          />
          threatened or removed
        </li>
      </ul>
    </section>
  )
}
