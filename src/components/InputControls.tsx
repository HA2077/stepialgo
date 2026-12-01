import type { FormEvent } from 'react'
import type { InputCaseType } from '../core/types'
import {
  MAX_INPUT_VALUES,
  parseCustomInput,
  parseTargetInput,
} from '../core/visualizerData'

interface InputControlsProps {
  caseType: InputCaseType
  size: number
  customInput: string
  showTarget?: boolean
  targetInput?: string
  onCaseChange: (caseType: InputCaseType) => void
  onSizeChange: (size: number) => void
  onCustomInputChange: (text: string) => void
  onTargetInputChange?: (text: string) => void
  onApplyCustom: (values: number[], target?: number) => void
  onClear: () => void
}

const CASES: { id: InputCaseType; label: string }[] = [
  { id: 'random', label: 'Random' },
  { id: 'best', label: 'Best Case' },
  { id: 'worst', label: 'Worst Case' },
]

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-stone-900'

const button =
  `rounded-md border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors duration-150 ${focusRing}`

export function InputControls({
  caseType,
  size,
  customInput,
  showTarget = false,
  targetInput = '',
  onCaseChange,
  onSizeChange,
  onCustomInputChange,
  onTargetInputChange = () => {},
  onApplyCustom,
  onClear,
}: InputControlsProps) {
  const arrayError = customInput.trim()
    ? parseCustomInput(customInput).error
    : null
  const targetError = showTarget && customInput.trim()
    ? parseTargetInput(targetInput).error
    : null
  const error = [arrayError, targetError].filter(Boolean).join(' ')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { values } = parseCustomInput(customInput)
    if (values.length === 0) return

    if (showTarget) {
      const { value, error: targetProblem } = parseTargetInput(targetInput)
      if (value === null || targetProblem) return
      onApplyCustom(values, value)
      return
    }

    onApplyCustom(values)
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-stone-200 px-5 py-3 dark:border-stone-800">
      <div role="group" aria-label="Input case" className="flex items-center gap-1">
        {CASES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={caseType === item.id}
            onClick={() => onCaseChange(item.id)}
            className={`${button} ${
              caseType === item.id
                ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200'
                : 'border-stone-200 text-stone-600 hover:border-stone-300 hover:text-stone-950 dark:border-stone-700 dark:text-stone-400 dark:hover:border-stone-600 dark:hover:text-stone-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <label className="flex min-w-44 flex-1 items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
          size
        </span>
        <input
          type="range"
          aria-label="Array size"
          min={5}
          max={MAX_INPUT_VALUES}
          step={1}
          value={size}
          onChange={(event) =>
            onSizeChange(
              Math.min(
                MAX_INPUT_VALUES,
                Math.max(5, Math.trunc(Number(event.target.value))),
              ),
            )
          }
          className={`h-1 w-full cursor-pointer accent-emerald-700 dark:accent-emerald-400 ${focusRing}`}
        />
        <span className="w-6 text-right font-mono text-[11px] tabular-nums text-stone-600 dark:text-stone-300">
          {size}
        </span>
      </label>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor="custom-input" className="sr-only">
          Custom input
        </label>
        <input
          id="custom-input"
          type="text"
          inputMode="numeric"
          spellCheck={false}
          placeholder="10, 3, 7, 1"
          value={customInput}
          aria-invalid={error !== null}
          aria-describedby={error ? 'custom-input-error' : undefined}
          onChange={(event) => onCustomInputChange(event.target.value)}
          className={`h-8 w-40 rounded-md border border-stone-200 bg-white px-2 font-mono text-[11px] tabular-nums text-stone-800 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 ${focusRing}`}
        />
        {showTarget ? (
          <>
            <label htmlFor="custom-target" className="sr-only">
              Target
            </label>
            <input
              id="custom-target"
              type="text"
              inputMode="numeric"
              spellCheck={false}
              placeholder="target"
              value={targetInput}
              aria-invalid={targetError !== null}
              onChange={(event) => onTargetInputChange(event.target.value)}
              className={`h-8 w-20 rounded-md border border-stone-200 bg-white px-2 font-mono text-[11px] tabular-nums text-stone-800 placeholder:text-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 ${focusRing}`}
            />
          </>
        ) : null}
        <button
          type="submit"
          className={`${button} h-8 border-stone-200 text-stone-600 hover:border-stone-300 hover:text-stone-950 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-600 dark:hover:text-stone-100`}
        >
          Apply
        </button>
        <button
          type="button"
          onClick={onClear}
          className={`${button} h-8 border-stone-200 text-stone-600 hover:border-rose-600 hover:text-rose-600 dark:border-stone-700 dark:text-stone-300 dark:hover:border-rose-400 dark:hover:text-rose-400`}
        >
          Clear
        </button>
      </form>

      {error ? (
        <p
          id="custom-input-error"
          role="alert"
          className="w-full font-mono text-[10px] text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
