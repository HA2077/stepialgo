import type { AlgorithmMeta } from '../data/registry'

export interface ComplexityPanelProps {
  algorithm?: AlgorithmMeta<unknown>
  stepCount?: number
  counters?: { comparisons: number; writes: number; visited: number }
  category?: string
}

type Tier = 'fast' | 'medium' | 'slow' | 'space'

interface Row {
  key: string
  label: string
  value: string
  tier: Tier
}

const TIER_STYLES: Record<Tier, string> = {
  fast: 'from-emerald-500 to-emerald-400 dark:from-emerald-400 dark:to-emerald-300',
  medium:
    'from-amber-500 to-amber-400 dark:from-amber-400 dark:to-amber-300',
  slow: 'from-rose-500 to-rose-400 dark:from-rose-400 dark:to-rose-300',
  space: 'from-stone-500 to-stone-400 dark:from-stone-400 dark:to-stone-300',
}

const TIER_TEXT: Record<Tier, string> = {
  fast: 'text-emerald-700 dark:text-emerald-300',
  medium: 'text-amber-700 dark:text-amber-300',
  slow: 'text-rose-700 dark:text-rose-300',
  space: 'text-stone-600 dark:text-stone-300',
}

function tierOf(expression: string): Tier {
  const value = expression.replace(/\s/g, '').toLowerCase()

  if (value.includes('n!') || value.includes('2^n')) return 'slow'
  if (value.includes('n²') || value.includes('n^2') || value.includes('nlog')) {
    return 'medium'
  }
  if (value.includes('unbounded')) return 'slow'
  return 'fast'
}

const COUNTERS: Array<{
  key: 'comparisons' | 'writes' | 'visited'
  label: string
}> = [
  { key: 'comparisons', label: 'Comparisons' },
  { key: 'writes', label: 'Writes' },
  { key: 'visited', label: 'Visited' },
]

function Counter({
  label,
  value,
}: {
  label: string
  value: number
}) {
  return (
    <div className="group relative overflow-hidden rounded-lg border border-stone-200/80 bg-stone-50/60 px-2.5 py-2 transition-colors dark:border-stone-800 dark:bg-stone-950/40">
      <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-500">
        {label}
      </dt>
      <dd className="mt-0.5 font-mono text-lg leading-none tabular-nums text-stone-900 dark:text-stone-100">
        {value.toLocaleString('en-US')}
      </dd>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100"
      />
    </div>
  )
}

export function ComplexityPanel({
  algorithm,
  stepCount,
  counters,
  category,
}: ComplexityPanelProps) {
  if (!algorithm) {
    return (
      <section
        aria-label="Complexity"
        className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-6 text-center dark:border-stone-700 dark:bg-stone-900/40"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-400 dark:text-stone-500">
          Complexity
        </p>
        <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
          Select an algorithm to see its cost model.
        </p>
      </section>
    )
  }

  const rows: Row[] = [
    {
      key: 'best',
      label: 'Best',
      value: algorithm.timeComplexity.best,
      tier: tierOf(algorithm.timeComplexity.best),
    },
    {
      key: 'average',
      label: 'Average',
      value: algorithm.timeComplexity.average,
      tier: tierOf(algorithm.timeComplexity.average),
    },
    {
      key: 'worst',
      label: 'Worst',
      value: algorithm.timeComplexity.worst,
      tier: tierOf(algorithm.timeComplexity.worst),
    },
    {
      key: 'space',
      label: 'Space',
      value: algorithm.spaceComplexity,
      tier: 'space',
    },
  ]

  return (
    <section
      aria-label="Complexity"
      className="group/panel relative flex min-h-0 shrink-0 flex-col gap-3 overflow-hidden rounded-2xl border border-stone-200 bg-white p-3 shadow-sm transition-shadow duration-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/70 to-transparent"
      />

      <header className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-400">
            Complexity
          </h2>
          {category ? (
            <span className="rounded-full bg-stone-100 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-stone-500 dark:bg-stone-800 dark:text-stone-400">
              {category}
            </span>
          ) : null}
        </div>
        {typeof stepCount === 'number' ? (
          <span className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-stone-500 dark:text-stone-400">
            <span
              aria-hidden="true"
              className="inline-block size-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse-ring"
            />
            {stepCount.toLocaleString('en-US')} steps
          </span>
        ) : null}
      </header>

      <dl className="space-y-1.5">
        {rows.map((row) => (
          <div key={row.key} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3">
            <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-stone-500 dark:text-stone-500">
              {row.label}
            </dt>
            <dd className="flex items-center gap-2">
              <span className={`font-mono text-sm tabular-nums ${TIER_TEXT[row.tier]}`}>
                {row.value}
              </span>
              <span
                aria-hidden="true"
                className={`h-1 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800`}
              >
                <span
                  className={`block h-full rounded-full bg-gradient-to-r ${TIER_STYLES[row.tier]} ${
                    row.tier === 'fast'
                      ? 'w-1/4'
                      : row.tier === 'medium'
                        ? 'w-1/2'
                        : row.tier === 'slow'
                          ? 'w-full'
                          : 'w-1/6'
                  }`}
                />
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <p className="relative border-t border-stone-200 pt-2 text-[13px] leading-relaxed text-stone-600 dark:border-stone-800 dark:text-stone-400">
        <span
          aria-hidden="true"
          className="absolute -top-px start-0 h-px w-8 bg-emerald-500/60"
        />
        {algorithm.lectureNote}
      </p>

      {counters ? (
        <div>
          <h3 className="mb-1.5 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-stone-500 dark:text-stone-500">
            <span aria-hidden="true" className="inline-block size-1 rounded-sm bg-emerald-500" />
            Live counters
          </h3>
          <dl className="grid grid-cols-3 gap-1.5">
            {COUNTERS.map(({ key, label }) => (
              <Counter key={key} label={label} value={counters[key]} />
            ))}
          </dl>
        </div>
      ) : null}
    </section>
  )
}
