export interface ComplexityRow {
  label: string
  value: string
}

interface ComplexityPanelProps {
  name: string
  note: string
  rows: ComplexityRow[]
  pseudocode: string[]
  activeLine?: number
}

export function ComplexityPanel({
  name,
  note,
  rows,
  pseudocode,
  activeLine,
}: ComplexityPanelProps) {
  return (
    <section
      aria-label="Algorithm details"
      className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {name || 'Algorithm details'}
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {note}
      </p>

      <dl className="mt-4 space-y-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60"
          >
            <dt className="text-xs text-slate-500 dark:text-slate-400">{row.label}</dt>
            <dd className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
        <p className="text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
          Pseudocode
        </p>
        <ol className="mt-2 space-y-1">
          {pseudocode.map((line, index) => {
            const active = activeLine === index + 1
            return (
              <li
                key={`${index}-${line}`}
                aria-current={active ? 'step' : undefined}
                className={`flex gap-2 rounded px-1 font-mono text-[11px] leading-5 transition-colors duration-200 ${
                  active
                    ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/70 dark:text-blue-200'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <span
                  className={`w-4 shrink-0 text-right tabular-nums ${
                    active
                      ? 'text-blue-500 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {index + 1}
                </span>
                <span className="whitespace-pre-wrap break-words">{line}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
