import type { GraphEdge, GraphInput, GraphNode } from '../core/types'

export type GridTool = 'wall' | 'weight' | 'start' | 'end'

export interface GridConfig {
  rows: number
  cols: number
  weights: number[]
  start: number
  end: number
}

export interface GridStroke {
  tool: GridTool
  wall: boolean
  weight: number
}

interface Cell {
  row: number
  col: number
}

export const TERRAIN_WEIGHTS = [1, 3, 5] as const

const MIN_SIZE = 2
const WALL = -1

export function cellIndex(cols: number, row: number, col: number): number {
  return row * cols + col
}

export function cellPosition(cols: number, index: number): Cell {
  return { row: Math.floor(index / cols), col: index % cols }
}

export function isWall(weight: number | undefined): boolean {
  return weight === WALL
}

export function createGrid(rows = 12, cols = 18): GridConfig {
  const safeRows = Math.max(MIN_SIZE, Math.trunc(rows))
  const safeCols = Math.max(MIN_SIZE, Math.trunc(cols))
  const middle = Math.floor(safeRows / 2)
  const row = middle % 2 === 0 ? Math.min(middle + 1, safeRows - 1) : middle

  return {
    rows: safeRows,
    cols: safeCols,
    weights: Array.from({ length: safeRows * safeCols }, () => 1),
    start: cellIndex(safeCols, row, 0),
    end: cellIndex(safeCols, row, safeCols - 1),
  }
}

export function resetGrid(grid: GridConfig): GridConfig {
  const fresh = createGrid(grid.rows, grid.cols)
  return { ...fresh, start: grid.start, end: grid.end }
}

export function gridToGraph(grid: GridConfig): GraphInput {
  const { rows, cols, weights, start, end } = grid
  const size = rows * cols
  const isOpen = (index: number) =>
    index === start || index === end || !isWall(weights[index])

  const nodes: GraphNode[] = []
  const open = new Set<number>()

  for (let index = 0; index < size; index += 1) {
    if (!isOpen(index)) continue
    const { row, col } = cellPosition(cols, index)
    open.add(index)
    nodes.push({ id: index, x: col, y: row, weight: Math.max(1, weights[index]) })
  }

  const edges: GraphEdge[] = []

  for (const index of open) {
    const { row, col } = cellPosition(cols, index)
    const right = index + 1
    const down = index + cols

    if (col + 1 < cols && open.has(right)) {
      edges.push({ from: index, to: right, weight: Math.max(1, weights[right]) })
    }
    if (row + 1 < rows && open.has(down)) {
      edges.push({ from: index, to: down, weight: Math.max(1, weights[down]) })
    }
  }

  return { nodes, edges, start, end, directed: false }
}

export function nextTerrainWeight(weight: number): number {
  if (weight < 3) return 3
  if (weight < 5) return 5
  return 1
}

function isEndpoint(grid: GridConfig, index: number): boolean {
  return index === grid.start || index === grid.end
}

function withWall(grid: GridConfig, index: number, wall: boolean): GridConfig {
  if (isEndpoint(grid, index)) return grid
  const current = isWall(grid.weights[index])
  if (current === wall) return grid

  const weights = grid.weights.slice()
  weights[index] = wall ? WALL : 1
  return { ...grid, weights }
}

function withWeight(grid: GridConfig, index: number, weight: number): GridConfig {
  if (isWall(grid.weights[index])) return grid
  if (grid.weights[index] === weight) return grid

  const weights = grid.weights.slice()
  weights[index] = weight
  return { ...grid, weights }
}

function withEndpoint(
  grid: GridConfig,
  index: number,
  tool: 'start' | 'end',
): GridConfig {
  const other = tool === 'start' ? grid.end : grid.start
  if (index === other || isWall(grid.weights[index])) return grid
  if (grid[tool] === index) return grid

  return { ...grid, [tool]: index }
}

export function beginStroke(
  grid: GridConfig,
  index: number,
  tool: GridTool,
): { grid: GridConfig; stroke: GridStroke } {
  if (tool === 'wall') {
    const wall = !isWall(grid.weights[index])
    return {
      grid: withWall(grid, index, wall),
      stroke: { tool, wall, weight: 1 },
    }
  }

  if (tool === 'weight') {
    const weight = nextTerrainWeight(grid.weights[index])
    return {
      grid: withWeight(grid, index, weight),
      stroke: { tool, wall: false, weight },
    }
  }

  return {
    grid: withEndpoint(grid, index, tool),
    stroke: { tool, wall: false, weight: 1 },
  }
}

export function continueStroke(
  grid: GridConfig,
  index: number,
  stroke: GridStroke,
): GridConfig {
  if (stroke.tool === 'wall') return withWall(grid, index, stroke.wall)
  if (stroke.tool === 'weight') return withWeight(grid, index, stroke.weight)
  return withEndpoint(grid, index, stroke.tool)
}
