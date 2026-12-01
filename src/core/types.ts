export type AlgorithmCategory =
  | 'sorting'
  | 'searching'
  | 'graph'
  | 'backtracking'
  | 'esoteric'

export type InputCaseType = 'random' | 'best' | 'worst'

export type HighlightRole =
  | 'active'
  | 'compare'
  | 'swap'
  | 'range'
  | 'visited'
  | 'frontier'
  | 'path'
  | 'sorted'

export interface Counters {
  comparisons: number
  writes: number
  visited: number
}

export interface Step<State> {
  state: State
  highlights: Partial<Record<HighlightRole, number[]>>
  counters: Counters
  note: string
  pseudoLine?: number
  toneValue?: number
}

export interface SortState {
  array: number[]
  auxiliary?: number[]
}
export type SearchState = number[]

export interface GraphNode {
  id: number
  x: number
  y: number
  weight?: number
}

export interface GraphEdge {
  from: number
  to: number
  weight: number
}

export interface GraphInput {
  nodes: GraphNode[]
  edges: GraphEdge[]
  start: number
  end: number
  directed?: boolean
}

export interface GraphState extends GraphInput {
  distances: number[]
}

export interface QueensState {
  n: number
  queens: number[]
}
