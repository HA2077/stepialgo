import type { AlgorithmCategory, HighlightRole, Step } from '../core/types'
import { barClassName, barGlow, barStateFor } from './barStyles'

export interface VisualizerProps {
  category: AlgorithmCategory
  steps: Step<number[]>[]
  index: number
  finished: boolean
}

const roleSet = (roles: Partial<Record<HighlightRole, number[]>>, role: HighlightRole) =>
  new Set(roles[role] ?? [])

function BarsView({ step }: { step: Step<number[]> }) {
  const values = step.state.slice(0, 40)
  const max = Math.max(...values, 1)
  const highlights = {
    active: roleSet(step.highlights, 'active'),
    compare: roleSet(step.highlights, 'compare'),
    swap: roleSet(step.highlights, 'swap'),
    sorted: roleSet(step.highlights, 'sorted'),
    range: roleSet(step.highlights, 'range'),
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-end">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 bottom-6 h-24 bg-gradient-to-t from-blue-500/10 to-transparent blur-2xl dark:from-blue-400/20"
      />
      <div className="relative flex h-full items-end gap-[3px] px-4 pb-6 pt-12 sm:gap-1.5 sm:px-7 sm:pb-8 sm:pt-16">
        {values.map((value, position) => {
          const state = barStateFor(position, highlights)
          const height = Math.max(8, (value / max) * 100)
          return (
            <div key={position} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
              <span
                className={`mb-1.5 hidden truncate text-center font-mono text-[10px] tabular-nums sm:block ${
                  state === 'active'
                    ? 'text-blue-600 dark:text-blue-300'
                    : state === 'sorted'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {value}
              </span>
              <div
                className="relative w-full rounded-t-lg"
                style={{ height: `${height}%` }}
              >
                <div
                  aria-hidden="true"
                  className={`absolute -inset-x-1 -inset-y-1 rounded-lg bg-blue-400 blur-md transition-opacity duration-300 ${barGlow(state)}`}
                />
                <div
                  className={`relative h-full w-full rounded-t-lg bg-[linear-gradient(90deg,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0)_28%,rgba(0,0,0,0.18)_100%)] bg-blend-overlay transition-[height,background] duration-200 ease-out ${barClassName(state)}`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] rounded-t-lg bg-white/40 dark:bg-white/25"
                />
              </div>
            </div>
          )
        })}
      </div>
      <div
        aria-hidden="true"
        className="relative mx-4 mb-4 h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent dark:via-slate-700"
      />
    </div>
  )
}

function CellsView({ step }: { step: Step<number[]> }) {
  const values = step.state
  const active = roleSet(step.highlights, 'active')
  const range = roleSet(step.highlights, 'range')
  const visited = roleSet(step.highlights, 'visited')
  const found = roleSet(step.highlights, 'sorted')
  const columns = values.length > 16 ? 8 : values.length > 8 ? 4 : values.length

  return (
    <div className="flex h-full w-full items-center justify-center px-6">
      <div
        className="grid gap-1.5 sm:gap-2.5"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, columns)}, minmax(0, 56px))` }}
      >
        {values.map((value, position) => {
          const isFound = found.has(position)
          const isActive = active.has(position)
          const isVisited = visited.has(position) && !isActive
          const isRange = range.has(position)
          const glow = isFound
            ? 'shadow-[0_0_22px_rgba(16,185,129,0.55)]'
            : isActive
              ? 'shadow-[0_0_22px_rgba(59,130,246,0.65)]'
              : isRange
                ? 'shadow-[0_0_12px_rgba(59,130,246,0.18)]'
                : ''
          return (
            <div key={position} className="flex flex-col items-center gap-1">
              <div
                className={`relative flex h-12 w-full items-center justify-center rounded-xl border font-mono text-sm font-semibold tabular-nums transition-all duration-200 ${glow} ${
                  isFound
                    ? 'border-emerald-400 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white dark:from-emerald-400 dark:to-emerald-500 dark:text-slate-950'
                    : isActive
                      ? 'border-blue-400 bg-gradient-to-br from-blue-500 to-blue-700 text-white dark:from-blue-400 dark:to-blue-600 dark:text-slate-950'
                      : isVisited
                        ? 'border-slate-300 bg-slate-100 text-slate-400 line-through dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-500'
                        : isRange
                          ? 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/70 dark:text-blue-200'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1 top-0 h-1/2 rounded-t-[10px] bg-gradient-to-b from-white/25 to-transparent"
                />
                <span className="relative">{found.size > 0 && isFound ? '✓' : value}</span>
              </div>
              <span className="font-mono text-[9px] tabular-nums text-slate-400 dark:text-slate-500">
                {position}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function GraphView({ step }: { step: Step<number[]> }) {
  const visited = roleSet(step.highlights, 'visited')
  const frontier = roleSet(step.highlights, 'frontier')
  const path = roleSet(step.highlights, 'path')
  const active = roleSet(step.highlights, 'active')
  const ordered = Array.from(new Set(step.state))
  const points = ordered.map((id, index) => {
    const angle = (index / Math.max(1, ordered.length)) * Math.PI * 2 - Math.PI / 2
    return { id, x: 50 + Math.cos(angle) * 35, y: 50 + Math.sin(angle) * 35 }
  })

  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <svg
        viewBox="0 0 100 100"
        className="h-full max-h-[340px] w-full max-w-[420px]"
        role="img"
        aria-label="Explored nodes"
      >
        <defs>
          <filter id="node-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {points.map((point, index) => {
          const next = points[(index + 1) % points.length]
          const live = visited.has(point.id) && visited.has(next.id)
          return (
            <line
              key={`edge-${point.id}`}
              x1={point.x}
              y1={point.y}
              x2={next.x}
              y2={next.y}
              strokeWidth="0.8"
              vectorEffect="non-scaling-stroke"
              className={live ? 'stroke-emerald-500 dark:stroke-emerald-400' : 'stroke-slate-300 dark:stroke-slate-700'}
            />
          )
        })}
        {points.map((point) => {
          const isActive = active.has(point.id)
          const isPath = path.has(point.id)
          const isVisited = visited.has(point.id)
          const isFrontier = frontier.has(point.id)
          const fill = isActive
            ? 'fill-blue-600 dark:fill-blue-400'
            : isPath
              ? 'fill-emerald-500 dark:fill-emerald-400'
              : isVisited
                ? 'fill-slate-400 dark:fill-slate-500'
                : isFrontier
                  ? 'fill-amber-400 dark:fill-amber-500'
                  : 'fill-white dark:fill-slate-900'
          const glowing = isActive || isPath
          return (
            <g key={`node-${point.id}`} filter={glowing ? 'url(#node-glow)' : undefined}>
              <circle
                cx={point.x}
                cy={point.y}
                r="4.6"
                className={`${fill} stroke-slate-400 dark:stroke-slate-500`}
                strokeWidth="0.8"
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={point.x}
                y={point.y + 1.2}
                textAnchor="middle"
                className={`text-[3px] font-semibold ${isActive || isPath ? 'fill-white' : 'fill-slate-600 dark:fill-slate-300'}`}
              >
                {point.id}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function BoardView({ step, n }: { step: Step<number[]>; n: number }) {
  const queens = step.state
  const active = roleSet(step.highlights, 'active')
  const threatened = roleSet(step.highlights, 'swap')
  const solved = roleSet(step.highlights, 'path')
  const cells = Array.from({ length: n * n }, (_, cell) => cell)

  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <div
        className="grid w-full max-w-[360px] overflow-hidden rounded-2xl border border-slate-300 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:shadow-black/40"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {cells.map((cell) => {
          const row = Math.floor(cell / n)
          const column = cell % n
          const dark = (row + column) % 2 === 1
          const isActive = active.has(cell)
          const isThreat = threatened.has(cell)
          const isSolved = solved.size > 0 && queens.includes(row)
          return (
            <div
              key={cell}
              className={`relative flex aspect-square items-center justify-center transition-colors duration-200 ${
                isActive
                  ? 'bg-blue-500 shadow-[inset_0_0_18px_rgba(255,255,255,0.35)] dark:bg-blue-500'
                  : isThreat
                    ? 'bg-red-200 dark:bg-red-900/60'
                    : isSolved
                      ? 'bg-emerald-200 dark:bg-emerald-900/50'
                      : dark
                        ? 'bg-slate-200 dark:bg-slate-800'
                        : 'bg-white dark:bg-slate-900'
              }`}
            >
              {queens.includes(row) ? (
                <span
                  aria-hidden="true"
                  className={`text-xl leading-none drop-shadow-sm sm:text-2xl ${
                    isSolved ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  ♛
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function Visualizer({ category, steps, index, finished }: VisualizerProps) {
  const step = steps[Math.min(index, Math.max(0, steps.length - 1))]

  if (!step) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-16 text-center">
        <p className="text-xs text-slate-500 dark:text-slate-400">Generating a preview trace…</p>
      </div>
    )
  }

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(59,130,246,0.16),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_50%_120%,rgba(37,99,235,0.28),transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-slate-300 opacity-25 dark:text-slate-600 dark:opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse at center, black 45%, transparent 85%)',
        }}
      />
      <div className="relative flex flex-1 flex-col">
        {category === 'sorting' || category === 'esoteric' ? <BarsView step={step} /> : null}
        {category === 'searching' ? <CellsView step={step} /> : null}
        {category === 'graph' ? <GraphView step={step} /> : null}
        {category === 'backtracking' ? <BoardView step={step} n={4} /> : null}
      </div>
      <div className="relative flex items-center gap-2 border-t border-slate-200/70 bg-white/60 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
            finished
              ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] dark:bg-emerald-400'
              : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)] dark:bg-blue-400'
          }`}
        />
        <p aria-live="polite" className="truncate text-[11px] text-slate-600 dark:text-slate-300">
          {step.note}
        </p>
      </div>
    </div>
  )
}
