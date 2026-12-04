// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Step } from '../core/types'

const { runPythonAlgorithm } = vi.hoisted(() => ({
  runPythonAlgorithm: vi.fn(),
}))

vi.mock('../core/pyRunner', () => ({
  runPythonAlgorithm,
  usePyodideStatus: () => 'ready',
}))

import App from '../App'

function makeSteps(notes: string[]): Step<unknown>[] {
  return notes.map((note, index) => ({
    state: index,
    highlights: {},
    counters: { comparisons: index, writes: 0, visited: 0 },
    note,
  }))
}

describe('App shell', () => {
  beforeEach(() => {
    runPythonAlgorithm.mockReset()
    runPythonAlgorithm.mockResolvedValue({ steps: [], sourceCode: '' })
    document.documentElement.classList.add('dark')
  })

  afterEach(() => {
    cleanup()
  })

  it('shows a spinner while Python runs, then renders the trace', async () => {
    let resolveRun: (value: {
      steps: Step<unknown>[]
      sourceCode: string
    }) => void = () => {}

    runPythonAlgorithm.mockReturnValue(
      new Promise((resolve) => {
        resolveRun = resolve
      }),
    )

    render(<App />)

    expect(runPythonAlgorithm).toHaveBeenCalledWith(
      'python/sorting/bubble_sort.py',
      expect.any(Array),
    )
    expect(screen.getByText('Running Python')).toBeTruthy()

    await act(async () => {
      resolveRun({ steps: makeSteps(['starting', 'done']), sourceCode: '' })
    })

    expect(screen.getByText('starting')).toBeTruthy()
    expect(
      screen.getByRole('slider', { name: 'Timeline' }).getAttribute('max'),
    ).toBe('1')
  })

  it('reruns Python when the algorithm changes and resets playback', async () => {
    runPythonAlgorithm
      .mockResolvedValueOnce({
        steps: makeSteps(['first']),
        sourceCode: '',
      })
      .mockResolvedValueOnce({
        steps: makeSteps(['second']),
        sourceCode: '',
      })

    render(<App />)
    await waitFor(() => expect(screen.getByText('first')).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: /Insertion Sort/ }))

    expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
      'python/sorting/insertion_sort.py',
      expect.any(Array),
    )
    await waitFor(() => expect(screen.getByText('second')).toBeTruthy())
  })

  it('toggles the dark class and favicon with the theme', async () => {
    const icon = document.createElement('link')
    icon.rel = 'icon'
    document.head.append(icon)

    render(<App />)

    await waitFor(() =>
      expect(icon.getAttribute('href')).toMatch(/logo-dark\.svg$/),
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    )

    await waitFor(() =>
      expect(document.documentElement.classList.contains('dark')).toBe(false),
    )
    expect(icon.getAttribute('href')).toMatch(/logo-light\.svg$/)

    icon.remove()
  })

  it('reruns with presets, custom input, and clear', async () => {
    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Worst Case' }))
    expect(runPythonAlgorithm.mock.calls.at(-1)?.[1]).toEqual(
      Array.from({ length: 12 }, (_, index) => 12 - index),
    )

    fireEvent.change(screen.getByLabelText('Custom input'), {
      target: { value: '10, 3, 7, 1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(runPythonAlgorithm.mock.calls.at(-1)?.[1]).toEqual([10, 3, 7, 1])

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    const cleared = runPythonAlgorithm.mock.calls.at(-1)?.[1]
    expect(Array.isArray(cleared)).toBe(true)
    expect(cleared).toHaveLength(12)
    expect(
      (screen.getByLabelText('Custom input') as HTMLInputElement).value,
    ).toBe('')
  })

  it('offers full input controls for esoteric algorithms', async () => {
    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Esoteric' }))

    expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
      'python/esoteric/bogo_sort.py',
      expect.any(Array),
    )
    expect(screen.getByLabelText('Custom input')).toBeTruthy()
    expect(screen.getByRole('slider', { name: 'Array size' })).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Custom input'), {
      target: { value: '10, 3, 7, 1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
      'python/esoteric/bogo_sort.py',
      [10, 3, 7, 1],
    )

    fireEvent.click(screen.getByRole('button', { name: 'Worst Case' }))
    expect(runPythonAlgorithm.mock.calls.at(-1)?.[1]).toEqual(
      Array.from({ length: 12 }, (_, index) => 12 - index),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(
      (screen.getByLabelText('Custom input') as HTMLInputElement).value,
    ).toBe('')
  })

  it('uses the explicit custom target and keeps preset targets generated', async () => {
    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Searching' }))
    fireEvent.change(screen.getByLabelText('Custom input'), {
      target: { value: '10, 3, 7, 1' },
    })
    fireEvent.change(screen.getByLabelText('Target'), {
      target: { value: '99' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(runPythonAlgorithm.mock.calls.at(-1)?.[1]).toEqual({
      array: [10, 3, 7, 1],
      target: 99,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Best Case' }))
    const presetInput = runPythonAlgorithm.mock.calls.at(-1)?.[1] as {
      array: number[]
      target: number
    }
    expect(presetInput.array).toContain(presetInput.target)
    expect((screen.getByLabelText('Target') as HTMLInputElement).value).toBe('')
  })

  it('renders the cells view with the active search target', async () => {
    runPythonAlgorithm.mockResolvedValue({
      steps: [
        {
          state: [10, 3, 7, 1],
          highlights: { active: [0] },
          counters: { comparisons: 0, writes: 0, visited: 0 },
          note: 'Ready',
        },
      ],
      sourceCode: '',
    })
    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Searching' }))
    fireEvent.change(screen.getByLabelText('Custom input'), {
      target: { value: '10, 3, 7, 1' },
    })
    fireEvent.change(screen.getByLabelText('Target'), {
      target: { value: '10' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    await waitFor(() =>
      expect(
        screen.getByRole('img', { name: /Search array values/ }),
      ).toBeTruthy(),
    )
    const badgeLabel = screen
      .getAllByText('Target')
      .find((node) => node.tagName === 'SPAN')
    expect(badgeLabel?.parentElement?.textContent).toContain('10')
  })

  it('runs graph algorithms on network-mode payloads', async () => {
    const graph = {
      nodes: [
        { id: 0, x: 100, y: 100 },
        { id: 1, x: 300, y: 100 },
      ],
      edges: [{ from: 0, to: 1, weight: 2 }],
      start: 0,
      end: 1,
      directed: false,
      distances: [0, 2],
    }
    runPythonAlgorithm.mockResolvedValue({
      steps: [
        {
          state: graph,
          highlights: { path: [0, 1] },
          counters: { comparisons: 0, writes: 0, visited: 0 },
          note: 'graph step',
        },
      ],
      sourceCode: '',
    })

    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Graph' }))
    await waitFor(() =>
      expect(screen.getByRole('group', { name: 'Graph mode' })).toBeTruthy(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Node-Edge Network' }))
    await waitFor(() =>
      expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
        'python/graph/bfs.py',
        expect.objectContaining({ mode: 'network' }),
      ),
    )
    expect(screen.getByLabelText('Node-edge graph canvas')).toBeTruthy()
  })

  it('renders the race page when Race Mode is selected', async () => {
    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Race Mode' }))

    expect(screen.getByLabelText('Race setup')).toBeTruthy()
    expect(screen.getByLabelText('Algorithm A')).toBeTruthy()
    expect(screen.getByLabelText('Algorithm B')).toBeTruthy()
  })
})
