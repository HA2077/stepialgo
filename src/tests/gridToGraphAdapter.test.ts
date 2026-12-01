import { describe, expect, it } from 'vitest'
import {
  beginStroke,
  cellIndex,
  cellPosition,
  continueStroke,
  createGrid,
  gridToGraph,
  isWall,
  nextTerrainWeight,
  resetGrid,
} from '../utils/gridToGraphAdapter'
import type { GridConfig } from '../utils/gridToGraphAdapter'

function wallAt(grid: GridConfig, index: number): GridConfig {
  return beginStroke(grid, index, 'wall').grid
}

describe('grid config', () => {
  it('creates an open grid with endpoints on the same row', () => {
    const grid = createGrid(12, 18)

    expect(grid.rows).toBe(12)
    expect(grid.cols).toBe(18)
    expect(grid.weights).toHaveLength(216)
    expect(grid.weights.some(isWall)).toBe(false)
    expect(grid.weights.every((weight) => weight === 1)).toBe(true)
    expect(grid.start).toBe(cellIndex(18, 7, 0))
    expect(grid.end).toBe(cellIndex(18, 7, 17))
  })

  it('clamps tiny grids to two by two', () => {
    const grid = createGrid(1, 0)

    expect(grid.rows).toBe(2)
    expect(grid.cols).toBe(2)
    expect(grid.start).toBe(cellIndex(2, 1, 0))
    expect(grid.end).toBe(cellIndex(2, 1, 1))
  })

  it('maps between flat indices and positions', () => {
    expect(cellPosition(6, 13)).toEqual({ row: 2, col: 1 })
    expect(cellIndex(6, 2, 1)).toBe(13)
  })

  it('wraps row and column coordinates around the grid', () => {
    expect(cellIndex(18, 7, 17)).toBe(143)
    expect(cellIndex(18, 0, 0)).toBe(0)
    expect(cellPosition(6, 0)).toEqual({ row: 0, col: 0 })
  })

  it('resets walls and weights but keeps the endpoints', () => {
    const grid = createGrid(4, 4)
    const dirty: GridConfig = {
      ...grid,
      weights: grid.weights.map((weight, index) =>
        index === 2 ? -1 : weight * 3,
      ),
      start: 6,
      end: 9,
    }

    const clean = resetGrid(dirty)

    expect(clean.weights.some(isWall)).toBe(false)
    expect(clean.weights.every((weight) => weight === 1)).toBe(true)
    expect(clean.start).toBe(6)
    expect(clean.end).toBe(9)
  })
})

describe('gridToGraph', () => {
  it('compiles an open grid into flat-indexed nodes and weighted edges', () => {
    const graph = gridToGraph(createGrid(2, 2))

    expect(graph.nodes).toHaveLength(4)
    expect(graph.nodes[3]).toEqual({ id: 3, x: 1, y: 1, weight: 1 })
    expect(graph.edges).toHaveLength(4)
    expect(graph.edges).toContainEqual({ from: 0, to: 1, weight: 1 })
    expect(graph.edges).toContainEqual({ from: 2, to: 3, weight: 1 })
    expect(graph.start).toBe(2)
    expect(graph.end).toBe(3)
    expect(graph.directed).toBe(false)
  })

  it('drops walls and every edge that touches them', () => {
    const grid = createGrid(3, 3)
    const walled = beginStroke(grid, 4, 'wall').grid
    const graph = gridToGraph(walled)

    expect(graph.nodes).toHaveLength(8)
    expect(graph.nodes.some((node) => node.id === 4)).toBe(false)
    expect(graph.edges.some((edge) => edge.from === 4 || edge.to === 4)).toBe(
      false,
    )
  })

  it('keeps the endpoints usable even when marked as walls', () => {
    const grid = createGrid(3, 3)
    const walled = {
      ...grid,
      weights: grid.weights.map((_, index) => (index === grid.start ? -1 : 1)),
    }
    const graph = gridToGraph(walled)

    expect(graph.nodes.some((node) => node.id === grid.start)).toBe(true)
    expect(graph.nodes.find((node) => node.id === grid.start)?.weight).toBe(1)
  })

  it('charges the terrain weight of the destination cell', () => {
    const grid = createGrid(2, 2)
    const weighted = beginStroke(grid, 1, 'weight').grid
    const graph = gridToGraph(weighted)

    expect(graph.nodes[1].weight).toBe(3)
    expect(graph.edges).toContainEqual({ from: 0, to: 1, weight: 3 })
    expect(graph.edges).toContainEqual({ from: 1, to: 3, weight: 1 })
  })
})

describe('grid strokes', () => {
  it('toggles walls and never walls an endpoint', () => {
    const grid = createGrid(4, 4)
    const painted = beginStroke(grid, 5, 'wall')

    expect(painted.grid.weights[5]).toBe(-1)
    expect(painted.stroke.wall).toBe(true)

    const erased = beginStroke(painted.grid, 5, 'wall')
    expect(erased.grid.weights[5]).toBe(1)

    expect(beginStroke(grid, grid.start, 'wall').grid).toBe(grid)
    expect(beginStroke(grid, grid.end, 'wall').grid).toBe(grid)
  })

  it('keeps terrain weight inside the same array as walls', () => {
    const grid = createGrid(4, 4)
    const painted = beginStroke(grid, 5, 'weight').grid

    expect(painted.weights).toHaveLength(grid.weights.length)
    expect(painted.weights[5]).toBe(3)
    expect(painted).not.toHaveProperty('walls')
  })

  it('cycles terrain weights through one, three and five', () => {
    const grid = createGrid(4, 4)
    const first = beginStroke(grid, 5, 'weight')
    const second = beginStroke(first.grid, 5, 'weight')
    const third = beginStroke(second.grid, 5, 'weight')

    expect(first.grid.weights[5]).toBe(3)
    expect(second.grid.weights[5]).toBe(5)
    expect(third.grid.weights[5]).toBe(1)
    expect(nextTerrainWeight(1)).toBe(3)
    expect(nextTerrainWeight(5)).toBe(1)
  })

  it('paints a dragged wall stroke across cells', () => {
    const grid = createGrid(4, 4)
    const { grid: started, stroke } = beginStroke(grid, 1, 'wall')
    const dragged = continueStroke(
      continueStroke(started, 2, stroke),
      3,
      stroke,
    )

    expect(dragged.weights.slice(1, 4)).toEqual([-1, -1, -1])
    expect(dragged.weights[dragged.start]).toBe(1)
  })

  it('erasing a wall stroke follows the stroke direction', () => {
    const grid = createGrid(4, 4)
    const walled = continueStroke(
      continueStroke(wallAt(grid, 1), 2, { tool: 'wall', wall: true, weight: 1 }),
      3,
      { tool: 'wall', wall: true, weight: 1 },
    )
    const erased = continueStroke(
      continueStroke(walled, 1, { tool: 'wall', wall: false, weight: 1 }),
      2,
      { tool: 'wall', wall: false, weight: 1 },
    )

    expect(erased.weights.slice(1, 4)).toEqual([1, 1, -1])
  })

  it('does not paint terrain over a wall', () => {
    const walled = wallAt(createGrid(4, 4), 5)

    expect(beginStroke(walled, 5, 'weight').grid).toBe(walled)
  })

  it('moves endpoints but refuses walls and the opposite endpoint', () => {
    const grid = createGrid(4, 4)
    const moved = beginStroke(grid, 6, 'start')
    expect(moved.grid.start).toBe(6)

    expect(beginStroke(grid, grid.end, 'start').grid).toBe(grid)
    expect(beginStroke(wallAt(grid, 2), 2, 'start').grid.weights[2]).toBe(-1)
    expect(beginStroke(wallAt(grid, 2), 2, 'start').grid.start).toBe(grid.start)
  })
})
