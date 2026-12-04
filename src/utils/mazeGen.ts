import type { GridConfig } from './gridToGraphAdapter'
import { cellIndex, cellPosition } from './gridToGraphAdapter'

export type Rng = () => number

const WALL = -1

interface Chamber {
  top: number
  bottom: number
  left: number
  right: number
}

function isOpen(weights: number[], index: number): boolean {
  return weights[index] !== WALL
}

function neighborsOf(grid: GridConfig, index: number): number[] {
  const { row, col } = cellPosition(grid.cols, index)
  const neighbors: number[] = []

  if (row > 0) neighbors.push(index - grid.cols)
  if (row + 1 < grid.rows) neighbors.push(index + grid.cols)
  if (col > 0) neighbors.push(index - 1)
  if (col + 1 < grid.cols) neighbors.push(index + 1)

  return neighbors
}

function reachableFrom(grid: GridConfig, weights: number[], from: number): Set<number> {
  const seen = new Set<number>([from])
  const queue = [from]

  for (let head = 0; head < queue.length; head += 1) {
    for (const neighbor of neighborsOf(grid, queue[head])) {
      if (!isOpen(weights, neighbor) || seen.has(neighbor)) continue
      seen.add(neighbor)
      queue.push(neighbor)
    }
  }

  return seen
}

function carveTo(
  grid: GridConfig,
  weights: number[],
  from: number,
  targets: Set<number>,
): void {
  const parent = new Map<number, number>()
  const seen = new Set<number>([from])
  const queue = [from]

  for (let head = 0; head < queue.length; head += 1) {
    const index = queue[head]

    if (targets.has(index)) {
      let node = index
      while (node !== from) {
        weights[node] = weights[node] === WALL ? 1 : weights[node]
        const next = parent.get(node)
        if (next === undefined) break
        node = next
      }
      weights[from] = weights[from] === WALL ? 1 : weights[from]
      return
    }

    for (const neighbor of neighborsOf(grid, index)) {
      if (seen.has(neighbor)) continue
      seen.add(neighbor)
      parent.set(neighbor, index)
      queue.push(neighbor)
    }
  }
}

function borderWalls(grid: GridConfig): number[] {
  const { rows, cols } = grid
  const weights = Array.from({ length: rows * cols }, () => 1)

  for (let col = 0; col < cols; col += 1) {
    weights[cellIndex(cols, 0, col)] = WALL
    weights[cellIndex(cols, rows - 1, col)] = WALL
  }

  for (let row = 0; row < rows; row += 1) {
    weights[cellIndex(cols, row, 0)] = WALL
    weights[cellIndex(cols, row, cols - 1)] = WALL
  }

  return weights
}

export function generateMaze(grid: GridConfig, rng: Rng = Math.random): GridConfig {
  const { rows, cols } = grid
  const weights = borderWalls(grid)
  const lastRoomRow = rows % 2 === 0 ? rows - 1 : rows - 2
  const lastRoomCol = cols % 2 === 0 ? cols - 1 : cols - 2
  const chambers: Chamber[] = [
    { top: 1, bottom: lastRoomRow, left: 1, right: lastRoomCol },
  ]

  while (chambers.length > 0) {
    const chamber = chambers.pop()
    if (!chamber) break

    const rowSpan = chamber.bottom - chamber.top
    const colSpan = chamber.right - chamber.left
    if (rowSpan < 2 || colSpan < 2) continue

    const splitHorizontally = rowSpan === colSpan ? rng() < 0.5 : rowSpan > colSpan

    if (splitHorizontally) {
      const wallRow = chamber.top + 1 + 2 * Math.floor(rng() * (rowSpan / 2))
      const passageCol =
        chamber.left + 2 * Math.floor(rng() * (colSpan / 2 + 1))

      for (let col = chamber.left; col <= chamber.right; col += 1) {
        weights[cellIndex(cols, wallRow, col)] = col === passageCol ? 1 : WALL
      }

      chambers.push(
        { ...chamber, bottom: wallRow - 1 },
        { ...chamber, top: wallRow + 1 },
      )
    } else {
      const wallCol = chamber.left + 1 + 2 * Math.floor(rng() * (colSpan / 2))
      const passageRow =
        chamber.top + 2 * Math.floor(rng() * (rowSpan / 2 + 1))

      for (let row = chamber.top; row <= chamber.bottom; row += 1) {
        weights[cellIndex(cols, row, wallCol)] = row === passageRow ? 1 : WALL
      }

      chambers.push(
        { ...chamber, right: wallCol - 1 },
        { ...chamber, left: wallCol + 1 },
      )
    }
  }

  weights[grid.start] = 1
  weights[grid.end] = 1

  const reachable = reachableFrom(grid, weights, grid.start)
  if (!reachable.has(grid.end)) carveTo(grid, weights, grid.end, reachable)

  return { ...grid, weights }
}

export function generateRandomScatter(
  grid: GridConfig,
  rng: Rng = Math.random,
): GridConfig {
  const weights = grid.weights.map((_, index) => {
    if (index === grid.start || index === grid.end) return 1
    return rng() < 0.28 ? WALL : 1
  })

  const reachable = reachableFrom(grid, weights, grid.start)
  if (!reachable.has(grid.end)) carveTo(grid, weights, grid.end, reachable)

  return { ...grid, weights }
}

export function clearMaze(grid: GridConfig): GridConfig {
  return {
    ...grid,
    weights: grid.weights.map(() => 1),
  }
}

export function generateWeightedTerrain(
  grid: GridConfig,
  rng: Rng = Math.random,
): GridConfig {
  const weights = grid.weights.map((weight, index) => {
    if (index === grid.start || index === grid.end || weight === WALL) {
      return weight === WALL ? WALL : 1
    }

    const roll = rng()
    if (roll < 0.12) return 5
    if (roll < 0.32) return 3
    return 1
  })

  return { ...grid, weights }
}
