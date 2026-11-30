export type BarState = 'idle' | 'active' | 'compare' | 'sorted' | 'range'

export function barStateFor(
  position: number,
  highlights: {
    active?: Set<number>
    compare?: Set<number>
    swap?: Set<number>
    sorted?: Set<number>
    range?: Set<number>
  },
): BarState {
  if (highlights.swap?.has(position) || highlights.active?.has(position)) return 'active'
  if (highlights.sorted?.has(position)) return 'sorted'
  if (highlights.range?.has(position)) return 'range'
  if (highlights.compare?.has(position)) return 'compare'
  return 'idle'
}

const BAR_STYLES: Record<BarState, string> = {
  active:
    'bg-gradient-to-t from-blue-600 via-blue-500 to-blue-400 shadow-[0_0_16px_rgba(37,99,235,0.35)] dark:from-blue-700 dark:via-blue-500 dark:to-blue-400',
  compare:
    'bg-gradient-to-t from-blue-700 via-blue-600 to-blue-500 dark:from-blue-800 dark:via-blue-600 dark:to-blue-500',
  sorted:
    'bg-gradient-to-t from-emerald-600 via-emerald-500 to-emerald-400 dark:from-emerald-700 dark:via-emerald-500 dark:to-emerald-400',
  range:
    'bg-gradient-to-t from-blue-400/70 to-blue-300/60 dark:from-blue-800 dark:to-blue-700',
  idle:
    'bg-gradient-to-t from-slate-600 via-slate-500 to-slate-400 dark:from-slate-800 dark:via-slate-700 dark:to-slate-600',
}

export function barClassName(state: BarState): string {
  return BAR_STYLES[state]
}

export function barGlow(state: BarState): string {
  switch (state) {
    case 'active':
      return 'opacity-40 dark:opacity-60'
    case 'sorted':
      return 'opacity-25 dark:opacity-40'
    default:
      return 'opacity-0'
  }
}
