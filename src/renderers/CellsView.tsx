import type { HighlightRole, SearchState, Step } from '../core/types'

interface CellsViewProps {
  step: Step<SearchState>
  target: number
}

const ROLE_PRIORITY: HighlightRole[] = [
  'path',
  'active',
  'visited',
  'range',
  'frontier',
  'compare',
  'swap',
  'sorted',
]

const ROLE_CLASSES: Partial<Record<HighlightRole, string>> = {
  path: 'border-emerald-700 bg-emerald-100 text-emerald-950 ring-1 ring-emerald-700 dark:border-emerald-400 dark:bg-emerald-400/20 dark:text-emerald-50 dark:ring-emerald-400',
  active:
    'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-100',
  visited:
    'border-rose-300 bg-rose-50 text-rose-700 line-through dark:border-rose-400/40 dark:bg-rose-400/10 dark:text-rose-300',
  range:
    'border-emerald-600 bg-emerald-50/60 text-stone-700 dark:border-emerald-400 dark:bg-emerald-400/5 dark:text-stone-200',
  frontier:
    'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400 dark:bg-amber-400/10 dark:text-amber-200',
  compare:
    'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400 dark:bg-amber-400/10 dark:text-amber-200',
  swap: 'border-rose-600 bg-rose-50 text-rose-800 dark:border-rose-400 dark:bg-rose-400/10 dark:text-rose-200',
  sorted:
    'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200',
}

const BASE_CELL =
  'border-stone-200 bg-stone-50 text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100'

function markedRoles(step: Step<SearchState>): Map<number, HighlightRole> {
  const marked = new Map<number, HighlightRole>()

  for (const role of ROLE_PRIORITY) {
    for (const index of step.highlights[role] ?? []) {
      if (!marked.has(index)) marked.set(index, role)
    }
  }

  return marked
}

export function CellsView({ step, target }: CellsViewProps) {
  const values = step.state
  const marked = markedRoles(step)

  return (
    <div className="flex h-full min-h-0 w-full flex-col justify-center">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
          Target
        </span>
        <span className="rounded-md border border-emerald-700 bg-emerald-50 px-2 py-1 font-mono text-[11px] font-medium tabular-nums text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200">
          {target}
        </span>
        <span className="font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
          {values.length} cells
        </span>
      </div>

      {values.length === 0 ? (
        <p className="rounded-md border border-stone-200 bg-stone-50 px-3 py-4 text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-950/40 dark:text-stone-400">
          Empty array
        </p>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div
            role="img"
            aria-label={`Search array values: ${values.join(', ')}`}
            className="flex w-max gap-1"
          >
            {values.map((value, index) => {
              const role = marked.get(index)
              return (
                <div key={index} className="flex w-10 flex-col items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="font-mono text-[9px] tabular-nums text-stone-500 dark:text-stone-400"
                  >
                    {index}
                  </span>
                  <div
                    aria-hidden="true"
                    className={`flex h-10 w-10 items-center justify-center rounded-md border font-mono text-[11px] tabular-nums transition-colors duration-150 ${(role && ROLE_CLASSES[role]) || BASE_CELL}`}
                  >
                    {value}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
