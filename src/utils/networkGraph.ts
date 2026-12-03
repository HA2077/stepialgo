import type { GraphInput, GraphNode } from '../core/types'

export type NetworkPreset = 'dijkstra' | 'diamond' | 'cycle'
export type NetworkEndpoint = 'start' | 'end'

export const NETWORK_WIDTH = 800
export const NETWORK_HEIGHT = 480
export const MIN_NETWORK_WEIGHT = 1
export const MAX_NETWORK_WEIGHT = 9

export function emptyNetworkGraph(): GraphInput {
  return { nodes: [], edges: [], start: -1, end: -1, directed: false }
}

export function nextNetworkWeight(graph: GraphInput): number {
  return (graph.edges.length % MAX_NETWORK_WEIGHT) + MIN_NETWORK_WEIGHT
}

export function nextNetworkId(nodes: GraphNode[]): number {
  return nodes.reduce((max, node) => Math.max(max, node.id), -1) + 1
}

export function addNetworkNode(graph: GraphInput, x: number, y: number): GraphInput {
  const id = nextNetworkId(graph.nodes)
  const start = graph.start === -1 ? id : graph.start
  const end = graph.start === -1 ? -1 : graph.end === -1 ? id : graph.end

  return {
    ...graph,
    nodes: [
      ...graph.nodes,
      {
        id,
        x: Math.max(0, Math.min(NETWORK_WIDTH, x)),
        y: Math.max(0, Math.min(NETWORK_HEIGHT, y)),
      },
    ],
    start,
    end,
  }
}

export function moveNetworkNode(
  graph: GraphInput,
  id: number,
  x: number,
  y: number,
): GraphInput {
  return {
    ...graph,
    nodes: graph.nodes.map((node) =>
      node.id === id
        ? {
            ...node,
            x: Math.max(0, Math.min(NETWORK_WIDTH, x)),
            y: Math.max(0, Math.min(NETWORK_HEIGHT, y)),
          }
        : node,
    ),
  }
}

export function connectNetworkNodes(
  graph: GraphInput,
  from: number,
  to: number,
  weight: number,
): GraphInput {
  if (from === to) return graph
  const exists = graph.edges.some(
    (edge) =>
      (edge.from === from && edge.to === to) ||
      (edge.from === to && edge.to === from),
  )
  if (exists) return graph

  return {
    ...graph,
    edges: [
      ...graph.edges,
      {
        from,
        to,
        weight: Math.max(
          MIN_NETWORK_WEIGHT,
          Math.min(MAX_NETWORK_WEIGHT, weight),
        ),
      },
    ],
  }
}

export function cycleNetworkEdgeWeight(
  graph: GraphInput,
  edgeIndex: number,
): GraphInput {
  return {
    ...graph,
    edges: graph.edges.map((edge, index) =>
      index === edgeIndex
        ? {
            ...edge,
            weight:
              edge.weight >= MAX_NETWORK_WEIGHT
                ? MIN_NETWORK_WEIGHT
                : edge.weight + 1,
          }
        : edge,
    ),
  }
}

export function setNetworkEndpoint(
  graph: GraphInput,
  id: number,
  endpoint: NetworkEndpoint,
): GraphInput {
  if (endpoint === 'start') {
    return {
      ...graph,
      start: id,
      end: graph.end === id ? graph.start : graph.end,
    }
  }

  return {
    ...graph,
    start: graph.start === id ? graph.end : graph.start,
    end: id,
  }
}

function presetNodes(points: Array<[number, number]>): GraphNode[] {
  return points.map(([x, y], id) => ({ id, x, y }))
}

export function networkPreset(name: NetworkPreset): GraphInput {
  if (name === 'diamond') {
    return {
      nodes: presetNodes([
        [400, 90],
        [180, 240],
        [620, 240],
        [400, 390],
      ]),
      edges: [
        { from: 0, to: 1, weight: 1 },
        { from: 0, to: 2, weight: 1 },
        { from: 1, to: 2, weight: 2 },
        { from: 1, to: 3, weight: 1 },
        { from: 2, to: 3, weight: 5 },
      ],
      start: 0,
      end: 3,
      directed: false,
    }
  }

  if (name === 'cycle') {
    return {
      nodes: presetNodes([
        [400, 90],
        [585, 200],
        [515, 405],
        [285, 405],
        [215, 200],
      ]),
      edges: [
        { from: 0, to: 1, weight: 1 },
        { from: 1, to: 2, weight: 2 },
        { from: 2, to: 3, weight: 1 },
        { from: 3, to: 4, weight: 3 },
        { from: 4, to: 0, weight: 1 },
      ],
      start: 0,
      end: 2,
      directed: false,
    }
  }

  return {
    nodes: presetNodes([
      [110, 240],
      [290, 120],
      [470, 240],
      [290, 360],
      [670, 240],
    ]),
    edges: [
      { from: 0, to: 1, weight: 10 },
      { from: 0, to: 3, weight: 5 },
      { from: 1, to: 2, weight: 1 },
      { from: 1, to: 3, weight: 2 },
      { from: 2, to: 4, weight: 4 },
      { from: 3, to: 4, weight: 9 },
    ],
    start: 0,
    end: 4,
    directed: false,
  }
}

