import { useEffect, useRef, useState } from 'react'
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'
import type { GraphInput, GraphState, HighlightRole, Step } from '../core/types'
import {
  NETWORK_HEIGHT,
  NETWORK_WIDTH,
  addNetworkNode,
  connectNetworkNodes,
  cycleNetworkEdgeWeight,
  emptyNetworkGraph,
  moveNetworkNode,
  networkPreset,
  nextNetworkWeight,
  setNetworkEndpoint,
} from '../utils/networkGraph'
import type { NetworkEndpoint, NetworkPreset } from '../utils/networkGraph'

interface NetworkViewProps {
  graph: GraphInput
  step?: Step<GraphState>
  readOnly?: boolean
  onGraphChange?: (graph: GraphInput) => void
}

type NetworkTool = 'select' | 'connect' | NetworkEndpoint

const TOOLS: Array<{ id: NetworkTool; label: string }> = [
  { id: 'select', label: 'Select' },
  { id: 'connect', label: 'Connect Edge' },
  { id: 'start', label: 'Set start' },
  { id: 'end', label: 'Set end' },
]

const PRESETS: Array<{ id: NetworkPreset; label: string }> = [
  { id: 'dijkstra', label: 'Dijkstra' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'cycle', label: 'Cycle' },
]

const ROLE_ORDER: HighlightRole[] = [
  'path',
  'active',
  'compare',
  'frontier',
  'visited',
]

const NODE_FILL: Record<string, string> = {
  path: 'fill-emerald-300 dark:fill-emerald-600',
  active: 'fill-blue-400 dark:fill-blue-500',
  compare: 'fill-rose-300 dark:fill-rose-500',
  frontier: 'fill-amber-300 dark:fill-amber-400',
  visited: 'fill-stone-300 dark:fill-stone-700',
  default: 'fill-stone-100 dark:fill-stone-800',
}

const EDGE_STROKE: Record<string, string> = {
  path: 'stroke-emerald-600 dark:stroke-emerald-400',
  active: 'stroke-blue-500 dark:stroke-blue-400',
  compare: 'stroke-rose-500 dark:stroke-rose-400',
  frontier: 'stroke-amber-500 dark:stroke-amber-400',
  visited: 'stroke-stone-400 dark:stroke-stone-600',
  default: 'stroke-stone-300 dark:stroke-stone-600',
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-stone-900'

const toolButton =
  `rounded-md border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${focusRing}`

function pointFrom(
  event: ReactPointerEvent<SVGSVGElement> | ReactMouseEvent<SVGRectElement>,
  currentTarget: SVGSVGElement | SVGRectElement,
): { x: number; y: number } {
  const rect = currentTarget.getBoundingClientRect()
  const width = rect.width || NETWORK_WIDTH
  const height = rect.height || NETWORK_HEIGHT

  return {
    x: ((event.clientX - rect.left) / width) * NETWORK_WIDTH,
    y: ((event.clientY - rect.top) / height) * NETWORK_HEIGHT,
  }
}

export function NetworkView({
  graph,
  step,
  readOnly = false,
  onGraphChange,
}: NetworkViewProps) {
  const [tool, setTool] = useState<NetworkTool>('select')
  const [pending, setPending] = useState<number | null>(null)
  const dragRef = useRef<number | null>(null)

  useEffect(() => {
    const stop = () => {
      dragRef.current = null
    }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
  }, [])

  const interactive = typeof onGraphChange === 'function' && !readOnly
  const highlights = step?.highlights ?? {}
  const sets = new Map<HighlightRole, Set<number>>(
    ROLE_ORDER.map((role) => [role, new Set(highlights[role] ?? [])]),
  )

  const nodeRole = (id: number): string => {
    for (const role of ROLE_ORDER) {
      if (sets.get(role)?.has(id)) return role
    }
    return 'default'
  }

  const edgeRole = (from: number, to: number): string => {
    for (const role of ROLE_ORDER) {
      const members = sets.get(role)
      if (members?.has(from) && members?.has(to)) return role
    }
    return 'default'
  }

  const connect = (id: number) => {
    if (!interactive || !onGraphChange) return
    if (pending === null) {
      setPending(id)
      return
    }
    onGraphChange(connectNetworkNodes(graph, pending, id, nextNetworkWeight(graph)))
    setPending(null)
  }

  const handleNodeClick = (id: number, shiftKey: boolean) => {
    if (!interactive || !onGraphChange) return
    if (shiftKey || tool === 'connect') {
      connect(id)
      return
    }
    if (tool === 'start' || tool === 'end') {
      onGraphChange(setNetworkEndpoint(graph, id, tool))
      setTool('select')
    }
  }

  const handleCanvasClick = (event: ReactMouseEvent<SVGRectElement>) => {
    if (!interactive || !onGraphChange || tool !== 'select') return
    const { x, y } = pointFrom(event, event.currentTarget)
    onGraphChange(addNetworkNode(graph, x, y))
  }

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (dragRef.current === null || !interactive || !onGraphChange) return
    const { x, y } = pointFrom(event, event.currentTarget)
    onGraphChange(moveNetworkNode(graph, dragRef.current, x, y))
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {typeof onGraphChange === 'function' ? (
        <div className="mb-2 flex shrink-0 flex-wrap items-center gap-2">
          <div role="group" aria-label="Network tool" className="flex flex-wrap gap-1">
          {TOOLS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-pressed={tool === item.id}
              disabled={!interactive}
              onClick={() => {
                setTool(item.id)
                setPending(null)
              }}
              className={`${toolButton} ${
                tool === item.id
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-400/10 dark:text-emerald-200'
                  : 'border-stone-200 text-stone-600 hover:border-stone-300 hover:text-stone-950 dark:border-stone-700 dark:text-stone-300 dark:hover:text-stone-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400">
          next weight {nextNetworkWeight(graph)}
        </span>

        <div role="group" aria-label="Network preset" className="flex flex-wrap gap-1">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-label={`${preset.label} preset`}
              disabled={!onGraphChange}
              onClick={() => {
                onGraphChange?.(networkPreset(preset.id))
                setPending(null)
                setTool('select')
              }}
              className={`${toolButton} h-7 border-stone-200 text-stone-500 hover:border-emerald-600 hover:text-emerald-700 dark:border-stone-700 dark:text-stone-400 dark:hover:border-emerald-400 dark:hover:text-emerald-300`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-label="Clear network"
          disabled={!onGraphChange}
          onClick={() => {
            onGraphChange?.(emptyNetworkGraph())
            setPending(null)
            setTool('select')
          }}
          className={`${toolButton} h-7 border-stone-200 text-stone-500 hover:border-rose-600 hover:text-rose-600 dark:border-stone-700 dark:text-stone-400 dark:hover:border-rose-400 dark:hover:text-rose-400`}
        >
          Clear
        </button>
        </div>
      ) : null}

      <svg
        aria-label="Node-edge graph canvas"
        viewBox={`0 0 ${NETWORK_WIDTH} ${NETWORK_HEIGHT}`}
        className="min-h-0 w-full flex-1 rounded-md border border-stone-300 bg-stone-50 dark:border-stone-600 dark:bg-stone-950/40"
        onPointerMove={handlePointerMove}
      >
        <rect
          data-canvas
          width={NETWORK_WIDTH}
          height={NETWORK_HEIGHT}
          fill="transparent"
          onClick={handleCanvasClick}
        />

        {graph.edges.map((edge, index) => {
          const from = graph.nodes.find((node) => node.id === edge.from)
          const to = graph.nodes.find((node) => node.id === edge.to)
          if (!from || !to) return null
          const role = edgeRole(edge.from, edge.to)

          return (
            <g key={`${edge.from}-${edge.to}-${index}`}>
              <line
                data-edge-index={index}
                aria-label={`Edge ${edge.from} to ${edge.to} weight ${edge.weight}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                strokeWidth={2}
                className={`${EDGE_STROKE[role] ?? EDGE_STROKE.default} ${interactive && tool === 'connect' ? 'cursor-pointer' : ''}`}
                onClick={() => {
                  if (tool === 'connect') {
                    onGraphChange?.(cycleNetworkEdgeWeight(graph, index))
                  }
                }}
              />
              <text
                x={(from.x + to.x) / 2}
                y={(from.y + to.y) / 2 - 6}
                textAnchor="middle"
                className="fill-stone-600 font-mono text-[11px] tabular-nums dark:fill-stone-300"
              >
                {edge.weight}
              </text>
            </g>
          )
        })}

        {graph.nodes.map((node) => {
          const role = nodeRole(node.id)
          const endpointStroke =
            node.id === graph.start
              ? 'stroke-emerald-700 dark:stroke-emerald-400'
              : node.id === graph.end
                ? 'stroke-blue-600 dark:stroke-blue-400'
                : 'stroke-stone-400 dark:stroke-stone-500'

          return (
            <g
              key={node.id}
              role={interactive ? 'button' : undefined}
              aria-label={`Node ${node.id}`}
              data-node-id={node.id}
              data-x={node.x}
              data-y={node.y}
              className={interactive ? 'cursor-grab' : undefined}
              onPointerDown={
                interactive
                  ? (event) => {
                      event.stopPropagation()
                      if (tool === 'select' && !event.shiftKey) {
                        dragRef.current = node.id
                      }
                    }
                  : undefined
              }
              onClick={
                interactive
                  ? (event) => {
                      event.stopPropagation()
                      handleNodeClick(node.id, event.shiftKey)
                    }
                  : undefined
              }
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={pending === node.id ? 21 : 18}
                strokeWidth={node.id === graph.start || node.id === graph.end ? 4 : 2}
                className={`${NODE_FILL[role] ?? NODE_FILL.default} ${endpointStroke}`}
              />
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                className="fill-stone-900 font-mono text-[11px] tabular-nums dark:fill-stone-100"
              >
                {node.id}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
