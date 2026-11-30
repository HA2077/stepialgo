import { describe, expect, it } from 'vitest'
import {
  buildGraphPreview,
  buildQueensPreview,
  buildSearchPreview,
  buildSortPreview,
} from '../core/previewRun'
import { buildDemoGraph } from '../core/demoGraph'

describe('sort preview', () => {
  const input = { values: [5, 2, 8, 1], caseType: 'random' }

  it('starts at the initial state and ends sorted', () => {
    const steps = buildSortPreview({ algorithmId: 'bubble-sort', ...input })

    expect(steps[0].state).toEqual([5, 2, 8, 1])
    expect(steps[0].counters).toEqual({ comparisons: 0, writes: 0, visited: 0 })
    expect(steps[steps.length - 1].state).toEqual([1, 2, 5, 8])
  })

  it('never rewinds the comparison counter', () => {
    const steps = buildSortPreview({ algorithmId: 'quick-sort', ...input })
    const comparisons = steps.map((step) => step.counters.comparisons)

    expect(comparisons).toEqual([...comparisons].sort((a, b) => a - b))
    expect(steps[steps.length - 1].state).toEqual([1, 2, 5, 8])
  })

  it('sorts every registered sorting algorithm', () => {
    for (const id of ['insertion-sort', 'merge-sort', 'selection-sort', 'tim-sort']) {
      const steps = buildSortPreview({ algorithmId: id, ...input })
      expect(steps[steps.length - 1].state).toEqual([1, 2, 5, 8])
    }
  })
})

describe('search preview', () => {
  it('finds the target and marks it', () => {
    const steps = buildSearchPreview({
      values: [1, 3, 5, 7, 9],
      target: 7,
      algorithmId: 'binary-search',
    })
    const last = steps[steps.length - 1]

    expect(last.note).toContain('Found 7')
    expect(last.highlights.sorted).toEqual([3])
  })

  it('stops early when the value is missing', () => {
    const steps = buildSearchPreview({
      values: [1, 3, 5],
      target: 4,
      algorithmId: 'linear-search',
    })

    expect(steps.some((step) => step.note.startsWith('Found'))).toBe(false)
    expect(steps.length).toBeLessThan(10)
  })
})

describe('graph preview', () => {
  it('visits the start node first and reaches the goal', () => {
    const graph = buildDemoGraph(7, 9).graph
    const steps = buildGraphPreview(graph)
    const last = steps[steps.length - 1]

    expect(steps[0].highlights.path).toEqual([graph.start])
    expect(last.highlights.sorted).toBeTruthy()
    expect(last.counters.visited).toBeGreaterThan(0)
  })
})

describe('queens preview', () => {
  it('places exactly n queens without conflicts', () => {
    const steps = buildQueensPreview(5)
    const final = steps[steps.length - 1].state

    expect(final).toHaveLength(5)
    expect(new Set(final).size).toBe(5)
  })
})
