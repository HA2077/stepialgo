// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GraphState, Step } from '../core/types'
import { GridView } from '../renderers/GridView'
import type { GridConfig } from '../utils/gridToGraphAdapter'
import { createGrid, isWall } from '../utils/gridToGraphAdapter'

interface HarnessProps {
  step?: Step<GraphState>
  onGenerateMaze?: () => void
  onGenerateTerrain?: () => void
  onClear?: () => void
  onGridSizeChange?: (rows: number, cols: number) => void
}

function Harness({
  step,
  onGenerateMaze,
  onGenerateTerrain,
  onClear,
  onGridSizeChange,
}: HarnessProps) {
  const [grid, setGrid] = useState<GridConfig>(() => createGrid(4, 4))

  return (
    <GridView
      grid={grid}
      step={step}
      onGridChange={setGrid}
      onGenerateMaze={onGenerateMaze}
      onGenerateTerrain={onGenerateTerrain}
      onClear={onClear}
      onGridSizeChange={onGridSizeChange}
    />
  )
}

function cells() {
  return Array.from(document.querySelectorAll('[data-cell-index]'))
}

function states() {
  return cells().map((cell) => cell.getAttribute('data-state'))
}

describe('GridView', () => {
  afterEach(cleanup)

  it('renders one cell per grid position with both endpoints labelled', () => {
    render(<Harness />)

    expect(cells()).toHaveLength(16)
    expect(screen.getByLabelText('Start, row 4, column 1')).toBeDefined()
    expect(screen.getByLabelText('Goal, row 4, column 4')).toBeDefined()
  })

  it('keeps the grid ratio fixed to its rows and columns', () => {
    render(<Harness />)

    const grid = screen.getByLabelText('Pathfinding grid')
    expect(grid.style.aspectRatio).toBe('4 / 4')
    expect(grid.className).toContain('w-auto')
  })

  it('paints a wall when the wall tool is active', () => {
    render(<Harness />)

    fireEvent.pointerDown(screen.getByLabelText('Cell, row 2, column 2'))

    expect(screen.getByLabelText('Wall, row 2, column 2')).toBeDefined()
  })

  it('paints a dragged stroke across cells', () => {
    render(<Harness />)

    fireEvent.pointerDown(screen.getByLabelText('Cell, row 1, column 1'))
    fireEvent.pointerOver(screen.getByLabelText('Cell, row 1, column 2'))
    fireEvent.pointerOver(screen.getByLabelText('Cell, row 1, column 3'))

    expect(states().slice(0, 3)).toEqual(['wall', 'wall', 'wall'])
  })

  it('moves the goal with the goal tool', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Goal' }))
    fireEvent.pointerDown(screen.getByLabelText('Cell, row 2, column 3'))

    expect(screen.getByLabelText('Goal, row 2, column 3')).toBeDefined()
  })

  it('cycles terrain weight with the weight tool', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Weight' }))
    const cell = screen.getByLabelText('Cell, row 2, column 2')

    fireEvent.pointerDown(cell)
    expect(states()[5]).toBe('terrain')
    expect(cells()[5].textContent).toBe('3')

    cleanup()
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Weight' }))
    fireEvent.pointerDown(screen.getByLabelText('Cell, row 2, column 2'))
    fireEvent.pointerDown(screen.getByLabelText('Cell, row 2, column 2'))
    expect(cells()[5].textContent).toBe('5')
  })

  it('never walls an endpoint', () => {
    render(<Harness />)

    fireEvent.pointerDown(screen.getByLabelText('Start, row 4, column 1'))

    expect(screen.getByLabelText('Start, row 4, column 1')).toBeDefined()
  })

  it('maps step highlights onto cell states', () => {
    const grid = createGrid(4, 4)
    const step: Step<GraphState> = {
      state: {
        nodes: [],
        edges: [],
        start: grid.start,
        end: grid.end,
        distances: [],
      },
      highlights: {
        visited: [0],
        frontier: [1],
        path: [2],
        active: [3],
        compare: [4],
      },
      counters: { comparisons: 0, writes: 0, visited: 5 },
      note: 'exploring',
    }

    render(<Harness step={step} />)

    expect(states().slice(0, 5)).toEqual([
      'visited',
      'frontier',
      'path',
      'active',
      'compare',
    ])
  })

  it('keeps endpoints above any highlight on the same cell', () => {
    const grid = createGrid(4, 4)
    const step: Step<GraphState> = {
      state: {
        nodes: [],
        edges: [],
        start: grid.start,
        end: grid.end,
        distances: [],
      },
      highlights: { path: [grid.start, grid.end] },
      counters: { comparisons: 0, writes: 0, visited: 0 },
      note: 'done',
    }

    render(<Harness step={step} />)

    expect(states()[grid.start]).toBe('start')
    expect(states()[grid.end]).toBe('goal')
  })

  it('renders the grid read-only without an onGridChange handler', () => {
    const grid = createGrid(3, 3)

    render(<GridView grid={grid} />)

    expect(cells()).toHaveLength(9)
    expect(screen.queryByRole('button', { name: 'Wall' })).toBeNull()
  })

  it('wires the preset buttons to their handlers', () => {
    const onGenerateMaze = vi.fn()
    const onGenerateTerrain = vi.fn()
    const onClear = vi.fn()

    render(
      <Harness
        onGenerateMaze={onGenerateMaze}
        onGenerateTerrain={onGenerateTerrain}
        onClear={onClear}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Maze' }))
    fireEvent.click(screen.getByRole('button', { name: 'Terrain' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(onGenerateMaze).toHaveBeenCalledTimes(1)
    expect(onGenerateTerrain).toHaveBeenCalledTimes(1)
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it('disables presets when no handlers are supplied', () => {
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Maze' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(screen.getByRole('button', { name: 'Clear' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  it('reports grid size changes', () => {
    const onGridSizeChange = vi.fn()

    render(<Harness onGridSizeChange={onGridSizeChange} />)

    fireEvent.click(screen.getByRole('button', { name: '12 by 18 grid' }))

    expect(onGridSizeChange).toHaveBeenCalledWith(12, 18)
  })

  it('marks walls painted through the adapter', () => {
    const grid = createGrid(2, 2)
    const walled: GridConfig = { ...grid, weights: [1, -1, 1, 1] }

    render(<GridView grid={walled} />)

    expect(isWall(walled.weights[1])).toBe(true)
    expect(states()).toEqual(['open', 'wall', 'start', 'goal'])
  })
})
