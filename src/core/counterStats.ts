export interface Metric {
  label: string
  value: string
}

export function formatCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  if (value < 1_000) return String(Math.trunc(value))
  if (value < 1_000_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}k`
  }
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
}


export function formatMetric(label: string, value: number): Metric {
  return { label, value: formatCount(value) }
}
