import { useMemo } from 'react'
import type { Counters } from '../core/types'
import { formatCount } from '../core/counterStats'
import { useCountUp } from '../core/useCountUp'

interface CountersPanelProps {
  counters: Counters[]
  note: string
  pseudoLine?: number
}

function Sparkline({ series, label }: { series: number[]; label: string }) {
  const max = Math.max(...series, 1)
  const width = 100
  const height = 32
  const step = width / Math.max(1, series.length - 1)

  const points = series
    .map((value, index) => {
      const x = index * step
      const y = height - (value / max) * (height - 4) - 2
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')

  return (
    <svg
      role="img"
      aria-label={`${label} over time`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="h-12 w-full"
    >
      <polygon points={`0,${height} ${points} ${width},${height}`} className="fill-blue-100 dark:fill-blue-950" />
      <polyline
        points={points}
        fill="none"
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-blue-600 dark:stroke-blue-400"
      />
    </svg>
  )
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  const shown = useCountUp(value)
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
        {label}
      </dt>
      <dd
        className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
          accent ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'
        }`}
      >
        {formatCount(shown)}
      </dd>
    </div>
  )
}

export function CountersPanel({ counters, note, pseudoLine }: CountersPanelProps) {
  const latest = counters[counters.length - 1]
  const series = useMemo(
    () => counters.map((counter) => counter.comparisons),
    [counters],
  )
  const hasTrace = counters.length > 0

  return (
    <section
      aria-label="Live counters"
      className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Live counters
        </h2>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          {counters.length} steps
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        <Stat label="Compares" value={latest?.comparisons ?? 0} accent />
        <Stat label="Writes" value={latest?.writes ?? 0} />
        <Stat label="Visited" value={latest?.visited ?? 0} />
      </dl>

      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
        <p className="text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
          Comparisons over time
        </p>
        {hasTrace ? (
          <Sparkline series={series} label="Comparisons" />
        ) : (
          <div className="mt-1 flex h-12 items-center justify-center rounded-lg border border-dashed border-slate-200 text-[10px] uppercase tracking-widest text-slate-400 dark:border-slate-700 dark:text-slate-500">
            awaits a trace
          </div>
        )}
      </div>

      <div className="mt-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
        <p className="text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
          {pseudoLine === undefined ? 'Current note' : `Step note · line ${pseudoLine}`}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {note || 'Run an algorithm to see what each step does.'}
        </p>
      </div>
    </section>
  )
}
