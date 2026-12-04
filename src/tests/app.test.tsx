// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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

const SORTING = /Sorting Watch comparisons/
const SEARCHING = /Searching Trace probes/
const GRAPH = /Graph \/ Pathfinding Draw walls/
const BACKTRACKING = /Backtracking — N-Queens Place queens/

function chooser() {
  return within(screen.getByLabelText('Algorithm chooser'))
}

function workspace() {
  return within(screen.getByLabelText('Visualizer workspace'))
}

function openCard(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function openAlgorithm(card: RegExp, pill: string | RegExp) {
  openCard(card)
  fireEvent.click(chooser().getByRole('button', { name: pill }))
}

describe('App shell', () => {
  beforeEach(() => {
    runPythonAlgorithm.mockReset()
    runPythonAlgorithm.mockResolvedValue({ steps: [], sourceCode: '' })
    Element.prototype.scrollIntoView = vi.fn()
    document.documentElement.classList.add('dark')
  })

  afterEach(() => {
    cleanup()
  })

  it('opens on a centered home screen with a slogan and six cards', async () => {
    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(2))

    const home = within(screen.getByLabelText('Categories'))
    expect(screen.getByText('Algorithms here go step by step.')).toBeTruthy()
    expect(home.getAllByRole('button')).toHaveLength(6)
    expect(home.getByRole('button', { name: SORTING }).textContent).toContain(
      '06',
    )
    expect(
      home.getByRole('button', { name: /Esoteric Delightfully/ }).textContent,
    ).toContain('04')
    expect(chooser().getByText(/Pick a category above/)).toBeTruthy()
    expect(screen.getByLabelText('Race workspace')).toBeTruthy()
  })

  it('brightens the decorative dot layer on card hover and focus', () => {
    render(<App />)

    const dots = screen
      .getByLabelText('Categories')
      .querySelector('[data-hovered]') as HTMLElement
    expect(dots.getAttribute('aria-hidden')).toBe('true')
    expect(dots.getAttribute('data-hovered')).toBe('none')

    const card = within(screen.getByLabelText('Categories')).getByRole(
      'button',
      { name: SORTING },
    )
    fireEvent.mouseEnter(card)
    expect(dots.getAttribute('data-hovered')).toBe('sorting')

    fireEvent.mouseLeave(card)
    expect(dots.getAttribute('data-hovered')).toBe('none')

    fireEvent.focus(card)
    expect(dots.getAttribute('data-hovered')).toBe('sorting')
  })

  it('opens the chosen algorithm in a full-screen workspace with a spinner', async () => {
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
    openAlgorithm(SORTING, /Bubble Sort/)

    expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
      'python/sorting/bubble_sort.py',
      expect.any(Array),
    )
    expect(workspace().getByText('Running Python')).toBeTruthy()

    await act(async () => {
      resolveRun({ steps: makeSteps(['starting', 'done']), sourceCode: '' })
    })

    expect(workspace().getByText('starting')).toBeTruthy()
    expect(
      workspace().getByRole('slider', { name: 'Timeline' }).getAttribute('max'),
    ).toBe('1')
  })

  it('reruns Python when a different algorithm pill is chosen', async () => {
    render(<App />)
    runPythonAlgorithm.mockResolvedValueOnce({
      steps: makeSteps(['first']),
      sourceCode: '',
    })
    openAlgorithm(SORTING, /Bubble Sort/)
    await waitFor(() => expect(workspace().getByText('first')).toBeTruthy())

    fireEvent.click(
      screen.getByRole('button', { name: '← Back' }),
    )
    runPythonAlgorithm.mockResolvedValueOnce({
      steps: makeSteps(['second']),
      sourceCode: '',
    })
    fireEvent.click(chooser().getByRole('button', { name: /Insertion Sort/ }))

    expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
      'python/sorting/insertion_sort.py',
      expect.any(Array),
    )
    await waitFor(() => expect(workspace().getByText('second')).toBeTruthy())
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
    openAlgorithm(SORTING, /Bubble Sort/)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalled())

    fireEvent.click(workspace().getByRole('button', { name: 'Worst Case' }))
    expect(runPythonAlgorithm.mock.calls.at(-1)?.[1]).toEqual(
      Array.from({ length: 12 }, (_, index) => 12 - index),
    )

    fireEvent.change(workspace().getByLabelText('Custom input'), {
      target: { value: '10, 3, 7, 1' },
    })
    fireEvent.click(workspace().getByRole('button', { name: 'Apply' }))
    expect(runPythonAlgorithm.mock.calls.at(-1)?.[1]).toEqual([10, 3, 7, 1])

    fireEvent.click(workspace().getByRole('button', { name: 'Clear' }))
    const cleared = runPythonAlgorithm.mock.calls.at(-1)?.[1]
    expect(Array.isArray(cleared)).toBe(true)
    expect(cleared).toHaveLength(12)
    expect(
      (workspace().getByLabelText('Custom input') as HTMLInputElement).value,
    ).toBe('')
  })

  it('uses the explicit custom target and keeps preset targets generated', async () => {
    render(<App />)
    openAlgorithm(SEARCHING, /Linear Search/)

    fireEvent.change(workspace().getByLabelText('Custom input'), {
      target: { value: '10, 3, 7, 1' },
    })
    fireEvent.change(workspace().getByLabelText('Target'), {
      target: { value: '99' },
    })
    fireEvent.click(workspace().getByRole('button', { name: 'Apply' }))
    expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
      'python/searching/linear_search.py',
      { array: [10, 3, 7, 1], target: 99 },
    )

    fireEvent.click(workspace().getByRole('button', { name: 'Best Case' }))
    const presetInput = runPythonAlgorithm.mock.calls.at(-1)?.[1] as {
      array: number[]
      target: number
    }
    expect(presetInput.array).toContain(presetInput.target)
    expect(
      (workspace().getByLabelText('Target') as HTMLInputElement).value,
    ).toBe('')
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
    openAlgorithm(SEARCHING, /Linear Search/)

    fireEvent.change(workspace().getByLabelText('Custom input'), {
      target: { value: '10, 3, 7, 1' },
    })
    fireEvent.change(workspace().getByLabelText('Target'), {
      target: { value: '10' },
    })
    fireEvent.click(workspace().getByRole('button', { name: 'Apply' }))

    await waitFor(() =>
      expect(
        screen.getByRole('img', { name: /Search array values/ }),
      ).toBeTruthy(),
    )
    const badgeLabel = workspace()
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
    openAlgorithm(GRAPH, /^Breadth-First Search/)

    await waitFor(() =>
      expect(workspace().getByRole('group', { name: 'Graph mode' })).toBeTruthy(),
    )
    const workModes = workspace().getByRole('group', {
      name: 'Graph work mode',
    })
    expect(
      within(workModes)
        .getByRole('button', { name: 'Maze Mode' })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(workspace().queryByRole('button', { name: 'Submit Grid' })).toBeNull()

    fireEvent.click(
      workspace().getByRole('button', { name: 'Node-Edge Network' }),
    )
    await waitFor(() =>
      expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
        'python/graph/bfs.py',
        expect.objectContaining({ mode: 'network' }),
      ),
    )
    expect(workspace().getByLabelText('Node-edge graph canvas')).toBeTruthy()
  })

  it('launches N-Queens directly from the Backtracking card', async () => {
    render(<App />)
    openCard(BACKTRACKING)

    await waitFor(() =>
      expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
        'python/backtracking/n_queens.py',
        { n: 4 },
      ),
    )
    expect(workspace().getByRole('group', { name: 'Board size' })).toBeTruthy()
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Algorithms' })).toBeNull(),
    )
  })

  it('offers esoteric algorithms from the chooser category pill', async () => {
    render(<App />)

    const categories = within(
      chooser().getByRole('group', { name: 'Algorithm category' }),
    )
    expect(categories.getByRole('button', { name: 'Esoteric' })).toBeTruthy()
    fireEvent.click(categories.getByRole('button', { name: 'Esoteric' }))

    fireEvent.click(chooser().getByRole('button', { name: /Bogo Sort/ }))

    await waitFor(() =>
      expect(runPythonAlgorithm).toHaveBeenLastCalledWith(
        'python/esoteric/bogo_sort.py',
        expect.any(Array),
      ),
    )
  })

  it('returns to the chooser from the full-screen Back button', async () => {
    render(<App />)
    openAlgorithm(SORTING, /Bubble Sort/)

    fireEvent.click(
      screen.getByRole('button', { name: '← Back' }),
    )

    await waitFor(() =>
      expect(screen.queryByLabelText('Visualizer workspace')).toBeNull(),
    )
    expect(chooser().getByRole('button', { name: /Bubble Sort/ })).toBeTruthy()
  })

  it('lays out the workspace as a fixed-height two-column grid', async () => {
    render(<App />)
    openAlgorithm(SORTING, /Bubble Sort/)

    const shell = screen.getByLabelText('Visualizer workspace')
    expect(shell.className).toContain('lg:h-[calc(100vh-3.5rem)]')
    expect(shell.className).toContain('lg:overflow-hidden')
    expect(shell.innerHTML).toContain('lg:grid-cols-[1fr_380px]')
    expect(shell.innerHTML).toContain('min-h-0 flex-1')
    expect(workspace().queryByText(/python\/sorting\/bubble_sort\.py/)).toBeNull()
    expect(shell.querySelector('.grid-cols-3')).toBeNull()
    await waitFor(() => {
      expect(screen.queryByLabelText('Categories')).toBeNull()
      expect(screen.queryByLabelText('Race workspace')).toBeNull()
    })
  })

  it('keeps race mode and navbar navigation intact', async () => {
    render(<App />)
    await waitFor(() => expect(runPythonAlgorithm).toHaveBeenCalledTimes(2))

    const raceTab = screen.getByRole('button', { name: 'Race Mode' })
    fireEvent.click(raceTab)

    expect(raceTab.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('Race setup')).toBeTruthy()
    expect(screen.getByLabelText('Algorithm A')).toBeTruthy()
    expect(screen.getByLabelText('Algorithm B')).toBeTruthy()
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled())
  })
})
