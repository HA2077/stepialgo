import type { Counters, HighlightRole, Step } from './types'

type Highlights = Partial<Record<HighlightRole, number[]>>

export interface SortPreviewInput {
  algorithmId: string
  values: number[]
  caseType: string
}

export interface SearchPreviewInput {
  values: number[]
  target: number
  algorithmId: string
}

export interface GraphPreviewInput {
  nodes: { id: number }[]
  edges: { from: number; to: number; weight: number }[]
  start: number
  end: number
}

export interface QueensPreviewInput {
  n: number
}

const PSEUDO_LINES = 5
const LINE_OFFSET = 100

function counter(comparisons: number, writes: number, visited = 0): Counters {
  return { comparisons, writes, visited }
}

interface SortTrace {
  states: number[][]
  ordered: number[]
}

function simulateSort(algorithmId: string, input: number[]): SortTrace {
  const values = [...input]
  const states: number[][] = [[...values]]
  const ordered: number[] = [0]

  const record = (prefixLength: number) => {
    states.push([...values])
    ordered.push(prefixLength)
  }

  switch (algorithmId) {
    case 'bubble-sort': {
      for (let end = values.length - 1; end > 0; end -= 1) {
        for (let index = 0; index < end; index += 1) {
          if (values[index] > values[index + 1]) {
            const swapValue = values[index]
            values[index] = values[index + 1]
            values[index + 1] = swapValue
          }
          record(values.length - 1 - end)
        }
      }
      break
    }
    case 'selection-sort': {
      for (let index = 0; index < values.length - 1; index += 1) {
        let smallest = index
        for (let scan = index + 1; scan < values.length; scan += 1) {
          if (values[scan] < values[smallest]) smallest = scan
          record(index)
        }
        const swapValue = values[index]
        values[index] = values[smallest]
        values[smallest] = swapValue
        record(index + 1)
      }
      break
    }
    case 'quick-sort': {
      const sort = (low: number, high: number) => {
        if (low >= high) return
        const pivot = values[high]
        let cursor = low
        for (let index = low; index < high; index += 1) {
          if (values[index] < pivot) {
            const swapValue = values[index]
            values[index] = values[cursor]
            values[cursor] = swapValue
            cursor += 1
          }
          record(low)
        }
        const pivotValue = values[cursor]
        values[cursor] = values[high]
        values[high] = pivotValue
        record(cursor + 1)
        sort(low, cursor - 1)
        sort(cursor + 1, high)
      }
      sort(0, values.length - 1)
      break
    }
    case 'tim-sort': {
      let runStart = 0
      while (runStart < values.length) {
        const runEnd = Math.min(runStart + 4, values.length)
        const run = values.slice(runStart, runEnd).sort((a, b) => a - b)
        for (let offset = 0; offset < run.length; offset += 1) {
          values[runStart + offset] = run[offset]
        }
        runStart = runEnd
        record(runEnd)
      }
      values.sort((a, b) => a - b)
      record(values.length)
      break
    }
    default: {
      for (let index = 1; index < values.length; index += 1) {
        const key = values[index]
        let cursor = index - 1
        while (cursor >= 0 && values[cursor] > key) {
          values[cursor + 1] = values[cursor]
          cursor -= 1
        }
        values[cursor + 1] = key
        record(index + 1)
      }
    }
  }

  states.push([...values])
  ordered.push(values.length)

  return { states, ordered }
}

function buildSortSteps({ algorithmId, values, caseType }: SortPreviewInput): Step<number[]>[] {
  const { states, ordered } = simulateSort(algorithmId, values)
  const steps: Step<number[]>[] = []
  let comparisons = 0
  let writes = 0

  states.forEach((state, index) => {
    const previous = states[index - 1]
    const highlights: Highlights = {}
    const sortedCount = Math.min(state.length, ordered[index] ?? 0)
    if (sortedCount > 0) {
      highlights.sorted = Array.from({ length: sortedCount }, (_, position) => position)
    }

    if (previous) {
      const changed: number[] = []
      for (let position = 0; position < state.length; position += 1) {
        if (state[position] !== previous[position]) changed.push(position)
      }
      if (changed.length > 0) {
        highlights.swap = changed
        writes += changed.length
      }
      highlights.compare = changed.length > 0 ? changed : [positionFor(index, states.length)]
      comparisons += 1
    }

    steps.push({
      state: [...state],
      highlights,
      counters: counter(comparisons, writes),
      note: describe(algorithmId, previous, state, comparisons),
      toneValue: states.length > 1 ? index / (states.length - 1) : 0,
      pseudoLine: LINE_OFFSET + 1 + (index % Math.max(1, PSEUDO_LINES)),
    })
  })

  if (steps[0]) {
    steps[0] = {
      ...steps[0],
      note: `Start: ${values.length} values in ${caseType} order.`,
    }
  }

  return steps
}

function positionFor(index: number, length: number): number {
  if (length <= 1) return 0
  return Math.round((index / (length - 1)) * (length - 1))
}

function describe(
  algorithmId: string,
  previous: number[] | null,
  state: number[],
  comparisons: number,
): string {
  if (!previous) return 'Initial state.'
  let first = -1
  let second = -1
  for (let position = 0; position < state.length; position += 1) {
    if (state[position] === previous[position]) continue
    if (first === -1) first = position
    else if (second === -1) second = position
  }
  const label = algorithmId.replace(/-/g, ' ')
  if (first >= 0 && second >= 0) {
    return `${label}: compare and swap positions ${first} and ${second} (comparison ${comparisons}).`
  }
  if (first >= 0) {
    return `${label}: move ${state[first]} into position ${first} (comparison ${comparisons}).`
  }
  return `${label}: scan continues (comparison ${comparisons}).`
}

function buildSearchSteps({ values, target, algorithmId }: SearchPreviewInput): Step<number[]>[] {
  const steps: Step<number[]>[] = []

  steps.push({
    state: [...values],
    highlights: { range: values.map((_, index) => index) },
    counters: counter(0, 0),
    note: `Looking for ${target} in ${values.length} sorted values.`,
  })

  let comparisons = 0
  const emit = (low: number, high: number, probe: number, found: boolean) => {
    comparisons += 1
    const range = Array.from({ length: Math.max(0, high - low + 1) }, (_, index) => low + index)
    const highlights: Highlights = { range, active: [probe], visited: [probe] }
    if (found) highlights.sorted = [probe]
    const value = values[probe]
    steps.push({
      state: [...values],
      highlights,
      counters: counter(comparisons, 0, comparisons),
      note: found
        ? `Found ${target} at index ${probe}.`
        : `${value} at index ${probe}; keep looking ${value < target ? 'right' : 'left'}.`,
      toneValue: values.length > 1 ? probe / (values.length - 1) : 0,
    })
  }

  if (algorithmId === 'linear-search') {
    for (let index = 0; index < values.length; index += 1) {
      const found = values[index] === target
      emit(0, values.length - 1, index, found)
      if (found) break
    }
    return steps
  }

  let low = 0
  let high = values.length - 1
  let guard = 0
  while (low <= high && guard < 64) {
    guard += 1
    const middle = Math.floor((low + high) / 2)
    const found = values[middle] === target
    emit(low, high, middle, found)
    if (found) break
    if (values[middle] < target) low = middle + 1
    else high = middle - 1
  }

  return steps
}

function buildGraphSteps({ nodes, edges, start, end }: GraphPreviewInput): Step<number[]>[] {
  const neighbours = new Map<number, number[]>()
  for (const node of nodes) neighbours.set(node.id, [])
  for (const edge of edges) {
    neighbours.get(edge.from)?.push(edge.to)
    neighbours.get(edge.to)?.push(edge.from)
  }

  const steps: Step<number[]>[] = []
  const visited: number[] = []
  const queue: number[] = [start]

  steps.push({
    state: [start],
    highlights: { path: [start] },
    counters: counter(0, 0, 0),
    note: `Start at node ${start}; target is node ${end}.`,
  })

  let guard = 0
  while (queue.length > 0 && guard < 80) {
    guard += 1
    const current = queue.shift()
    if (current === undefined || visited.includes(current)) continue
    visited.push(current)

    const reached = current === end
    steps.push({
      state: [current, ...visited],
      highlights: reached
        ? { sorted: [...visited], path: [...visited] }
        : { active: [current], visited: [...visited], frontier: [...queue] },
      counters: counter(guard, 0, visited.length),
      note: reached
        ? `Reached node ${end} after visiting ${visited.length} nodes.`
        : `Visited node ${current}; ${queue.length} node(s) waiting.`,
      toneValue: nodes.length > 1 ? current / (nodes.length - 1) : 0,
    })
    if (reached) break

    for (const next of neighbours.get(current) ?? []) {
      if (!visited.includes(next)) queue.push(next)
    }
  }

  return steps
}

function buildQueensSteps({ n }: QueensPreviewInput): Step<number[]>[] {
  const queens: number[] = []
  const steps: Step<number[]>[] = []

  const isSafe = (row: number, column: number) =>
    queens.every(
      (existingRow, existingColumn) =>
        existingRow !== row && Math.abs(existingColumn - column) !== Math.abs(existingRow - row),
    )

  const place = (row: number): boolean => {
    if (row === n) return true
    for (let column = 0; column < n; column += 1) {
      const safe = isSafe(row, column)
      const placed = queens.map((existingRow, existingColumn) => existingRow * n + existingColumn)
      steps.push({
        state: [...queens, ...(safe ? [row] : [])],
        highlights: {
          active: [row * n + column],
          visited: placed,
          ...(safe ? {} : { swap: [row * n + column] }),
        },
        counters: counter(steps.length + 1, placed.length, steps.length),
        note: safe
          ? `Place a queen at row ${row}, column ${column}.`
          : `Row ${row}, column ${column} is attacked; backtrack.`,
        toneValue: n > 1 ? column / (n - 1) : 0,
      })
      if (safe) {
        queens.push(row)
        if (place(row + 1)) return true
        queens.pop()
      }
    }
    return false
  }

  place(0)

  const solved = queens.map((row, column) => row * n + column)
  steps.push({
    state: [...queens],
    highlights: { path: solved, sorted: solved },
    counters: counter(steps.length, queens.length, steps.length),
    note: `Solved: ${n} queens, no two share a row, column or diagonal.`,
    toneValue: 1,
  })

  return steps
}

export function buildSortPreview(input: SortPreviewInput): Step<number[]>[] {
  return buildSortSteps(input)
}

export function buildSearchPreview(input: SearchPreviewInput): Step<number[]>[] {
  return buildSearchSteps(input)
}

export function buildGraphPreview(input: GraphPreviewInput): Step<number[]>[] {
  return buildGraphSteps(input)
}

export function buildQueensPreview(n: number): Step<number[]>[] {
  return buildQueensSteps({ n: Math.max(4, Math.min(8, n)) })
}
