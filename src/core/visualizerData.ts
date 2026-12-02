import type { GraphState, QueensState, SortState } from './types'

export const MAX_INPUT_VALUES = 80
const MAX_VALUE = 999

export interface ParsedInput {
  values: number[]
  error: string | null
}

export const parseCustomInput = (text: string): ParsedInput => {
  const tokens = text
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean)

  if (tokens.length === 0) {
    return { values: [], error: 'Enter numbers separated by commas.' }
  }

  const values: number[] = []
  let invalid = false

  for (const token of tokens) {
    const value = Number(token)
    if (!Number.isFinite(value)) {
      invalid = true
      continue
    }
    values.push(Math.min(MAX_VALUE, Math.max(0, Math.trunc(value))))
  }

  if (values.length > MAX_INPUT_VALUES) values.length = MAX_INPUT_VALUES

  let error: string | null = null
  if (invalid) error = 'Use numbers separated by commas.'
  else if (tokens.length > MAX_INPUT_VALUES) {
    error = `Using the first ${MAX_INPUT_VALUES} values.`
  }

  return { values, error }
}

export interface ParsedTarget {
  value: number | null
  error: string | null
}

export const parseTargetInput = (text: string): ParsedTarget => {
  const token = text.trim()
  if (!token) return { value: null, error: 'Enter a target integer.' }

  const value = Number(token)
  if (!Number.isInteger(value)) {
    return { value: null, error: 'Target must be a whole number.' }
  }

  return { value: Math.min(999, Math.max(-999, value)), error: null }
}

export const isSortState = (value: unknown): value is SortState =>
  typeof value === 'object' &&
  value !== null &&
  Array.isArray((value as SortState).array)

export const isSearchInput = (
  value: unknown,
): value is { array: number[]; target: number } =>
  typeof value === 'object' &&
  value !== null &&
  Array.isArray((value as { array?: unknown }).array) &&
  typeof (value as { target?: unknown }).target === 'number'

export const isSearchState = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'number')

export const isGraphState = (value: unknown): value is GraphState => {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Partial<GraphState>
  return (
    Array.isArray(state.nodes) &&
    Array.isArray(state.edges) &&
    Array.isArray(state.distances) &&
    typeof state.start === 'number' &&
    typeof state.end === 'number'
  )
}

export const isQueensState = (value: unknown): value is QueensState => {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Partial<QueensState>
  return (
    typeof state.n === 'number' &&
    Array.isArray(state.queens) &&
    state.queens.every((col) => typeof col === 'number')
  )
}
