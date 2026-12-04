import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { GraphState, HighlightRole, Step } from '../core/types'
import type { GridConfig, GridTool } from '../utils/gridToGraphAdapter'
import { beginStroke, continueStroke, isWall } from '../utils/gridToGraphAdapter'

export interface GridViewProps {
  grid: GridConfig
  step?: Step<GraphState>
  readOnly?: boolean
  onGridChange?: (grid: GridConfig) => void
  onGenerateMaze?: () => void
  onGenerateScatter?: () => void
  onGenerateTerrain?: () => void
  onClear?: () => void
  onGridSizeChange?: (rows: number, cols: number) => void
}

type CellState =
  | 'open'
  | 'wall'
  | 'terrain'
  | 'start'
  | 'goal'
  | 'visited'
  | 'frontier'
  | 'path'
  | 'active'
  | 'compare'

const TOOLS: Array<{ id: GridTool; label: string }> = [
  { id: 'wall', label: 'Wall' },
  { id: 'weight', label: 'Weight' },
  { id: 'start', label: 'Start' },
  { id: 'end', label: 'Goal' },
]

const SIZES = [
  { rows: 8, cols: 12, label: 'S' },
  { rows: 12, cols: 18, label: 'M' },
  { rows: 16, cols: 24, label: 'L' },
]

const ROLE_ORDER: HighlightRole[] = [
  'path',
  'active',
  'compare',
  'frontier',
  'visited',
]

const CELL_STYLES: Record<CellState, string> = {
  open: 'bg-stone-50 dark:bg-stone-900',
  wall: 'bg-stone-700 dark:bg-stone-300',
  terrain:
    'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
  start: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-stone-950',
  goal: 'bg-blue-600 text-white dark:bg-blue-500',
  visited: 'bg-stone-300 dark:bg-stone-700',
  frontier: 'bg-amber-300 text-amber-950 dark:bg-amber-400 dark:text-stone-950',
  path: 'bg-emerald-300 text-emerald-950 dark:bg-emerald-600 dark:text-stone-50',
  active: 'bg-blue-400 text-white dark:bg-blue-500',
  compare: 'bg-rose-300 text-rose-950 dark:bg-rose-500 dark:text-stone-950',
}

function cellLabel(state: CellState, row: number, col: number): string {
  const position = `row ${row + 1}, column ${col + 1}`

  switch (state) {
    case 'start':
      return `Start, ${position}`
    case 'goal':
      return `Goal, ${position}`
    case 'wall':
      return `Wall, ${position}`
    case 'visited':
      return `Visited, ${position}`
    case 'frontier':
      return `Frontier, ${position}`
    case 'path':
      return `Path, ${position}`
    case 'active':
      return `Active, ${position}`
    case 'compare':
      return `Comparing, ${position}`
    default:
      return `Cell, ${position}`
  }
}

export function GridView({
  grid,
  step,
  readOnly = false,
  onGridChange,
  onGenerateMaze,
  onGenerateScatter,
  onGenerateTerrain,
  onClear,
  onGridSizeChange,
}: GridViewProps) {
  const [tool, setTool] = useState<GridTool>('wall')
  const strokeRef = useRef<{
    active: boolean
    tool: GridTool
    wall: boolean
    weight: number
  } | null>(null)
  const draftRef = useRef<GridConfig>(grid)

  useEffect(() => {
    draftRef.current = grid
  }, [grid])

  useEffect(() => {
    const stop = () => {
      strokeRef.current = null
    }

    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)

    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [])

  const interactive = typeof onGridChange === 'function' && !readOnly

  const cellFrom = (event: ReactPointerEvent<HTMLDivElement>): number | null => {
    const target = event.target as HTMLElement
    const cell = target.closest<HTMLElement>('[data-cell-index]')
    if (!cell) return null

    const index = Number(cell.dataset.cellIndex)
    return Number.isInteger(index) ? index : null
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || !onGridChange) return

    const index = cellFrom(event)
    if (index === null) return

    event.preventDefault()
    const result = beginStroke(draftRef.current, index, tool)
    strokeRef.current = { active: true, ...result.stroke }
    draftRef.current = result.grid
    if (result.grid !== grid) onGridChange(result.grid)
  }

  const handlePointerOver = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stroke = strokeRef.current
    if (!interactive || !stroke?.active || !onGridChange) return

    const index = cellFrom(event)
    if (index === null) return

    const next = continueStroke(draftRef.current, index, stroke)
    if (next === draftRef.current) return

    draftRef.current = next
    onGridChange(next)
  }

  const highlighted = new Map<number, HighlightRole>()

  for (const role of ROLE_ORDER) {
    for (const index of step?.highlights[role] ?? []) {
      if (!highlighted.has(index)) highlighted.set(index, role)
    }
  }

  const cells = Array.from({ length: grid.rows * grid.cols }, (_, index) => {
    const row = Math.floor(index / grid.cols)
    const col = index % grid.cols
    const weight = grid.weights[index]
    const role = highlighted.get(index)

    let state: CellState
    if (index === grid.start) state = 'start'
    else if (index === grid.end) state = 'goal'
    else if (isWall(weight)) state = 'wall'
    else if (role === 'path') state = 'path'
    else if (role === 'active') state = 'active'
    else if (role === 'compare') state = 'compare'
    else if (role === 'frontier') state = 'frontier'
    else if (role === 'visited') state = 'visited'
    else if (weight > 1) state = 'terrain'
    else state = 'open'

    const terrainOnly = state === 'terrain'

    return (
      <div
        key={index}
        data-cell-index={index}
        data-state={state}
        role="img"
        aria-label={cellLabel(state, row, col)}
        className={`flex h-full w-full items-center justify-center rounded-[2px] text-[9px] font-semibold tabular-nums transition-colors duration-75 ${CELL_STYLES[state]}`}
      >
        {state === 'start' ? 'S' : null}
        {state === 'goal' ? 'G' : null}
        {terrainOnly ? weight : null}
      </div>
    )
  })

  return (
    <section className="flex h-full min-h-0 w-full min-w-0 flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div className="flex flex-wrap items-center gap-2">
        {interactive ? (
          <div
            role="group"
            aria-label="Grid tool"
            className="flex items-center gap-0.5 rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800"
          >
            {TOOLS.map((item) => {
              const selected = item.id === tool

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTool(item.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    selected
                      ? 'bg-white text-emerald-700 shadow-sm dark:bg-stone-950 dark:text-emerald-300'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        ) : null}

        <div className="ms-auto flex flex-wrap items-center justify-end gap-1.5">
          {onGridSizeChange ? (
            <div
              role="group"
              aria-label="Grid size"
              className="flex items-center gap-0.5 rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800"
            >
              {SIZES.map((size) => {
                const selected =
                  size.rows === grid.rows && size.cols === grid.cols

                return (
                  <button
                    key={size.label}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`${size.rows} by ${size.cols} grid`}
                    onClick={() => onGridSizeChange(size.rows, size.cols)}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      selected
                        ? 'bg-white text-emerald-700 shadow-sm dark:bg-stone-950 dark:text-emerald-300'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                    }`}
                  >
                    {size.label}
                  </button>
                )
              })}
            </div>
          ) : null}
          {readOnly ? (
            <>
              <button
                type="button"
                onClick={onGenerateMaze}
                disabled={!onGenerateMaze}
                className="whitespace-nowrap rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-40 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Recursive Maze
              </button>
              <button
                type="button"
                onClick={onGenerateScatter}
                disabled={!onGenerateScatter}
                className="whitespace-nowrap rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-40 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Random Scatter
              </button>
              <button
                type="button"
                onClick={onGenerateTerrain}
                disabled={!onGenerateTerrain}
                className="whitespace-nowrap rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-40 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                Weighted Terrain
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={onClear}
            disabled={!onClear}
            className="rounded-lg px-2.5 py-1 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-40 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-auto">
        <div
          role="group"
          aria-label="Pathfinding grid"
          onPointerDown={handlePointerDown}
          onPointerOver={handlePointerOver}
          className={`mx-auto grid h-full w-auto max-w-full min-w-0 touch-none select-none gap-[2px] rounded-md border border-stone-300 bg-stone-50 p-1 dark:border-stone-600 dark:bg-stone-950/40 ${
            interactive ? 'cursor-crosshair' : ''
          }`}
          style={{
            aspectRatio: `${grid.cols} / ${grid.rows}`,
            gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`,
          }}
        >
          {cells}
        </div>
      </div>

      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500 dark:text-stone-400">
        <li className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-emerald-600"
          />
          start
        </li>
        <li className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-blue-600"
          />
          goal
        </li>
        <li className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-amber-300"
          />
          frontier / terrain
        </li>
        <li className="inline-flex items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-stone-400"
          />
          visited
        </li>
      </ul>

      {interactive ? (
        <p className="text-[11px] text-stone-500 dark:text-stone-400">
          Drag to paint walls or terrain. The Weight tool cycles each cell
          through 1, 3 and 5.
        </p>
      ) : null}
    </section>
  )
}
