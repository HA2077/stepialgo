// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GraphState, SortState, Step } from '../core/types'

const { runPythonAlgorithm } = vi.hoisted(() => ({
  runPythonAlgorithm: vi.fn(),
}))

vi.mock('../core/pyRunner', () => ({
  runPythonAlgorithm,
  usePyodideStatus: () => 'ready',
}))

import { RacePage } from '../pages/RacePage'

function sortSteps(total: number): Step<SortState>[] {
  return Array.from({ length: total }, (_, index) => ({
    state: { array: [3, 1, 2] },
    highlights: {},
    counters: { comparisons: index, writes: 0, visited: 0 },
    note: `step ${index}`,
  }))
}

const graphState: GraphState = {
  nodes: [
    { id: 0, x: 0, y: 0 },
    { id: 1, x: 9, y: 5 },
  ],
  edges: [{ from: 0, to: 1, weight: 1 }],
  start: 0,
  end: 1,
  directed: false,
  distances: [0, 1],
}

const graphSteps: Step<GraphState>[] = [
  {
    state: graphState,
    highlights: { path: [0, 1] },
    counters: { comparisons: 1, writes: 1, visited: 2 },
    note: 'graph step',
  },
]

describe('RacePage', () => {
  beforeEach(() => {
    runPythonAlgorithm.mockReset()
    let call = 0
    runPythonAlgorithm.mockImplementation(async (pyPath: string) => {
      if (pyPath.includes('/graph/')) return { steps: graphSteps, sourceCode: '' }
      call += 1
      return { steps: sortSteps(call === 1 ? 2 : 3), sourceCode: '' }
    })
  })

  afterEach(cleanup)

  it('runs both algorithms with deep-cloned copies of one generated input', async () => {
    render(<RacePage />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(2))

    const inputA = runPythonAlgorithm.mock.calls[0][1]
    const inputB = runPythonAlgorithm.mock.calls[1][1]
    expect(inputA).toEqual(inputB)
    expect(inputA).not.toBe(inputB)

    expect(screen.queryByLabelText('Custom input')).toBeNull()
    expect(screen.queryByLabelText('Target')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Apply custom race input' })).toBeNull()

    const bars = screen.getAllByRole('img', { name: /Array values/ })
    expect(bars).toHaveLength(2)
    expect(bars[0].closest('.trace-grid')?.className).toContain('items-stretch')
    expect(bars[0].parentElement?.parentElement?.className).toContain('h-full')
  })

  it('does not offer graph races', async () => {
    render(<RacePage />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(2))

    expect(screen.queryByRole('button', { name: 'graph' })).toBeNull()
    expect(screen.queryByLabelText('Race graph shape')).toBeNull()
  })

  it('advances the shared timeline past the shorter trace', async () => {
    render(<RacePage />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(2))

    fireEvent.change(screen.getByRole('slider', { name: 'Timeline' }), {
      target: { value: '2' },
    })

    expect(screen.getByRole('status').textContent).toMatch(/finished in 2 steps/)
    const notes = screen.getAllByText(/^step /).map((node) => node.textContent)
    expect(notes).toContain('step 1')
    expect(notes).toContain('step 2')
  })
})
