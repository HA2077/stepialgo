import { describe, expect, it } from 'vitest'
import type { GridConfig } from '../utils/gridToGraphAdapter'
import { cellPosition, createGrid } from '../utils/gridToGraphAdapter'
import {
  clearMaze,
  generateMaze,
  generateRandomScatter,
  generateWeightedTerrain,
} from '../utils/mazeGen'

function seeded(seed: number) {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function isOpen(weights: number[], index: number): boolean {
  return weights[index] !== -1
}

function reaches(grid: GridConfig): boolean {
  const seen = new Set<number>([grid.start])
  const queue = [grid.start]

  for (let head = 0; head < queue.length; head += 1) {
    const index = queue[head]
    const { row, col } = cellPosition(grid.cols, index)
    const neighbors: number[] = []

    if (row > 0) neighbors.push(index - grid.cols)
    if (row + 1 < grid.rows) neighbors.push(index + grid.cols)
    if (col > 0) neighbors.push(index - 1)
    if (col + 1 < grid.cols) neighbors.push(index + 1)

    for (const neighbor of neighbors) {
      if (!isOpen(grid.weights, neighbor) || seen.has(neighbor)) continue
      seen.add(neighbor)
      queue.push(neighbor)
    }
  }

  return seen.has(grid.end)
}

describe('generateMaze', () => {
  it('builds walls while keeping the endpoints open', () => {
    const grid = createGrid(12, 18)
    const maze = generateMaze(grid, seeded(7))

    expect(maze.weights.some((weight) => weight === -1)).toBe(true)
    expect(maze.weights[maze.start]).toBe(1)
    expect(maze.weights[maze.end]).toBe(1)
    expect(maze.rows).toBe(grid.rows)
    expect(maze.cols).toBe(grid.cols)
  })

  it('keeps every endpoint reachable across sizes and seeds', () => {
    const sizes: Array<[number, number]> = [
      [2, 2],
      [5, 7],
      [9, 9],
      [12, 18],
      [15, 10],
    ]

    for (const [rows, cols] of sizes) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const maze = generateMaze(createGrid(rows, cols), seeded(seed))
        expect(reaches(maze)).toBe(true)
      }
    }
  })

  it('is deterministic for the same seed', () => {
    const first = generateMaze(createGrid(10, 10), seeded(42))
    const second = generateMaze(createGrid(10, 10), seeded(42))

    expect(first.weights).toEqual(second.weights)
  })

  it('keeps the grid array the same length as before', () => {
    const grid = createGrid(12, 18)
    const maze = generateMaze(grid, seeded(2))

    expect(maze.weights).toHaveLength(grid.weights.length)
  })

  it('reconnects the endpoints when they start boxed in', () => {
    const grid = createGrid(9, 9)
    const boxed: GridConfig = {
      ...grid,
      weights: grid.weights.map((_, index) =>
        [
          grid.start + 1,
          grid.start - grid.cols,
          grid.start + grid.cols,
          grid.end - 1,
          grid.end - grid.cols,
          grid.end + grid.cols,
        ].includes(index)
          ? -1
          : 1,
      ),
    }

    const maze = generateMaze(boxed, seeded(3))

    expect(maze.weights[maze.start]).toBe(1)
    expect(maze.weights[maze.end]).toBe(1)
    expect(reaches(maze)).toBe(true)
  })
})

describe('generateRandomScatter', () => {
  it('scatters walls while guaranteeing a path for every seed', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const scatter = generateRandomScatter(createGrid(12, 18), seeded(seed))

      expect(scatter.weights.some((weight) => weight === -1)).toBe(true)
      expect(scatter.weights[scatter.start]).toBe(1)
      expect(scatter.weights[scatter.end]).toBe(1)
      expect(reaches(scatter)).toBe(true)
    }
  })
})

describe('clearMaze', () => {
  it('removes every wall and resets terrain', () => {
    const maze = generateMaze(createGrid(12, 18), seeded(9))
    const cleared = clearMaze(maze)

    expect(cleared.weights.every((weight) => weight === 1)).toBe(true)
    expect(cleared.start).toBe(maze.start)
    expect(cleared.end).toBe(maze.end)
  })
})

describe('generateWeightedTerrain', () => {
  it('only paints terrain weights and leaves the endpoints light', () => {
    const grid = createGrid(12, 18)
    const terrain = generateWeightedTerrain(grid, seeded(11))

    expect(terrain.weights.every((weight) => [1, 3, 5].includes(weight))).toBe(
      true,
    )
    expect(terrain.weights[terrain.start]).toBe(1)
    expect(terrain.weights[terrain.end]).toBe(1)
    expect(terrain.weights.some((weight) => weight > 1)).toBe(true)
  })

  it('keeps walls unweighted and is deterministic', () => {
    const grid = createGrid(9, 9)
    const maze = generateMaze(grid, seeded(4))
    const first = generateWeightedTerrain(maze, seeded(5))
    const second = generateWeightedTerrain(maze, seeded(5))

    expect(first.weights).toEqual(second.weights)
    for (const index of maze.weights.keys()) {
      if (maze.weights[index] === -1) expect(first.weights[index]).toBe(-1)
    }
  })
})
