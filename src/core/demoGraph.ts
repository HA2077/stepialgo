import type { GraphInput, GraphNode } from '../core/types'

export interface DemoGraph {
  graph: GraphInput
  points: { x: number; y: number }[]
}

const NODE_COUNT = 9

function distance(
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function buildDemoGraph(seed = 7, count = NODE_COUNT): DemoGraph {
  let state = seed
  const next = () => {
    state = (state * 1103515245 + 12345) % 2147483648
    return state / 2147483648
  }

  const points = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + next() * 0.45
    const radius = 0.32 + next() * 0.14
    return {
      x: Math.round((0.5 + Math.cos(angle) * radius) * 1000) / 1000,
      y: Math.round((0.5 + Math.sin(angle) * radius) * 1000) / 1000,
    }
  })

  const nodes: GraphNode[] = points.map((point, id) => ({ id, ...point }))
  const edges: GraphInput['edges'] = []
  const seen = new Set<string>()

  for (let from = 0; from < count; from += 1) {
    const neighbours = points
      .map((point, to) => ({ to, gap: distance(point, points[from]) }))
      .filter((candidate) => candidate.to !== from)
      .sort((a, b) => a.gap - b.gap)
      .slice(0, 2)

    for (const neighbour of neighbours) {
      const key = [from, neighbour.to].sort((a, b) => a - b).join('-')
      if (seen.has(key)) continue
      seen.add(key)
      edges.push({
        from,
        to: neighbour.to,
        weight: 1 + Math.round(neighbour.gap * 10),
      })
    }
  }

  return {
    graph: {
      nodes,
      edges,
      start: 0,
      end: Math.floor(count / 2),
      directed: false,
    },
    points,
  }
}
