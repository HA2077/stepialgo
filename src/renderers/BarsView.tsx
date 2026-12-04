import type { HighlightRole, SortState, Step } from '../core/types'

interface BarsViewProps {
  step: Step<SortState>
}

const ROLE_PRIORITY: HighlightRole[] = [
  'swap',
  'active',
  'compare',
  'sorted',
  'range',
  'visited',
  'frontier',
  'path',
]

const ROLE_COLORS: Partial<Record<HighlightRole, string>> = {
  active: 'bg-emerald-700 dark:bg-emerald-400',
  compare: 'bg-amber-500 dark:bg-amber-400',
  swap: 'bg-rose-600 dark:bg-rose-400',
  range:
    'border border-emerald-700 bg-emerald-50 dark:border-emerald-400 dark:bg-emerald-400/10',
  visited: 'bg-stone-400 dark:bg-stone-600',
  frontier: 'bg-amber-400 dark:bg-amber-300',
  path: 'bg-emerald-600 dark:bg-emerald-300',
  sorted: 'bg-emerald-600 dark:bg-emerald-300',
}

const BASE_BAR = 'bg-stone-300 dark:bg-stone-600'

function markedRoles(step: Step<SortState>): Map<number, HighlightRole> {
  const marked = new Map<number, HighlightRole>()

  for (const role of ROLE_PRIORITY) {
    for (const index of step.highlights[role] ?? []) {
      if (!marked.has(index)) marked.set(index, role)
    }
  }

  return marked
}

function barColor(role: HighlightRole | undefined): string {
  return (role && ROLE_COLORS[role]) || BASE_BAR
}

function barHeight(value: number, max: number): string {
  if (!Number.isFinite(value) || value <= 0) return '2px'
  return `${Math.round((value / max) * 100)}%`
}

export function BarsView({ step }: BarsViewProps) {
  const { array, auxiliary } = step.state
  const marked = markedRoles(step)
  const showLabels = array.length <= 30
  const max = Math.max(1, ...array.map((value) => Math.max(0, value)))
  const auxMax = auxiliary?.length
    ? Math.max(1, ...auxiliary.map((value) => Math.max(0, value)))
    : 1
  const slotCount = Math.max(array.length, auxiliary?.length ?? 0)

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div
        role="img"
        aria-label={`Array values: ${array.join(', ')}`}
        className="flex min-h-0 flex-1 items-end gap-0.5 sm:gap-1"
      >
        {array.map((value, index) => (
          <div
            key={index}
            className="flex h-full min-w-0 flex-1 flex-col justify-end"
          >
            <div
              aria-hidden="true"
              className={`w-full rounded-t-sm transition-[height,background-color] duration-200 ease-out motion-reduce:transition-none ${barColor(marked.get(index))}`}
              style={{ height: barHeight(value, max) }}
            />
            {showLabels ? (
              <span
                aria-hidden="true"
                className="mt-1 truncate text-center font-mono text-[9px] tabular-nums leading-none text-stone-500 dark:text-stone-400"
              >
                {value}
              </span>
            ) : null}
          </div>
        ))}
      </div>

      {auxiliary?.length ? (
        <div className="mt-4 border-t border-stone-200 pt-3 dark:border-stone-800">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
            auxiliary
          </p>
          <div
            role="img"
            aria-label={`Auxiliary values: ${auxiliary.join(', ')}`}
            className="mt-2 flex h-16 shrink-0 items-end gap-0.5 sm:gap-1"
          >
            {Array.from({ length: slotCount }, (_, index) => {
              const value = auxiliary[index]
              return value === undefined ? (
                <div
                  key={index}
                  aria-hidden="true"
                  className="h-full min-w-0 flex-1 border-b border-dashed border-stone-200 dark:border-stone-700"
                />
              ) : (
                <div
                  key={index}
                  className="flex h-full min-w-0 flex-1 flex-col justify-end"
                >
                  <div
                    aria-hidden="true"
                    className={`w-full rounded-t-sm transition-[height,background-color] duration-200 ease-out motion-reduce:transition-none ${barColor(marked.get(index))}`}
                    style={{ height: barHeight(value, auxMax) }}
                  />
                  {showLabels ? (
                    <span
                      aria-hidden="true"
                      className="mt-1 truncate text-center font-mono text-[9px] tabular-nums leading-none text-stone-500 dark:text-stone-400"
                    >
                      {value}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
