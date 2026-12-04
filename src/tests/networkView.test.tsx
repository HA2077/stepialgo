// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { GraphInput, GraphState, Step } from '../core/types'
import { NetworkView } from '../renderers/NetworkView'
import { emptyNetworkGraph, networkPreset } from '../utils/networkGraph'

function Harness({
  initial = networkPreset('diamond'),
  readOnly = false,
}: {
  initial?: GraphInput
  readOnly?: boolean
}) {
  const [graph, setGraph] = useState<GraphInput>(initial)
  return (
    <NetworkView
      graph={graph}
      step={undefined}
      readOnly={readOnly}
      onGraphChange={setGraph}
    />
  )
}

function nodes() {
  return Array.from(document.querySelectorAll('[data-node-id]'))
}

function edges() {
  return Array.from(document.querySelectorAll('[data-edge-index]'))
}

function canvas() {
  return document.querySelector('[data-canvas]') as SVGRectElement
}

function addNodeAt(x: number, y: number) {
  fireEvent.click(canvas(), { clientX: x, clientY: y })
}

describe('NetworkView', () => {
  afterEach(cleanup)

  it('loads presets and clears the canvas', () => {
    render(<Harness />)
    expect(nodes()).toHaveLength(4)

    fireEvent.click(screen.getByLabelText('Cycle preset'))
    expect(nodes()).toHaveLength(5)

    fireEvent.click(screen.getByLabelText('Clear network'))
    expect(nodes()).toHaveLength(0)
    expect(edges()).toHaveLength(0)
  })

  it('disables manual tools but keeps presets active in read-only mode', () => {
    render(<Harness readOnly />)

    expect(screen.getByLabelText('Select')).toHaveProperty('disabled', true)
    expect(screen.getByLabelText('Connect Edge')).toHaveProperty(
      'disabled',
      true,
    )
    expect(screen.getByLabelText('Cycle preset')).toHaveProperty(
      'disabled',
      false,
    )

    addNodeAt(100, 80)
    expect(nodes()).toHaveLength(4)
  })

  it('adds nodes and auto-assigns the first two as endpoints', () => {
    render(<Harness initial={emptyNetworkGraph()} />)

    addNodeAt(100, 80)
    addNodeAt(300, 120)

    expect(nodes()).toHaveLength(2)
    expect(nodes()[0].getAttribute('data-x')).toBe('100')
    expect(nodes()[1].getAttribute('data-y')).toBe('120')
    expect(screen.getByLabelText('Node 0').querySelector('circle')?.getAttribute('class')).toContain(
      'stroke-emerald-700',
    )
    expect(screen.getByLabelText('Node 1').querySelector('circle')?.getAttribute('class')).toContain(
      'stroke-blue-600',
    )
  })

  it('drags nodes to reposition them', () => {
    render(<Harness />)
    const node = screen.getByLabelText('Node 0')

    fireEvent.pointerDown(node)
    fireEvent.pointerMove(screen.getByLabelText('Node-edge graph canvas'), {
      clientX: 240,
      clientY: 160,
    })
    fireEvent.pointerUp(window)

    expect(node.getAttribute('data-x')).toBe('240')
    expect(node.getAttribute('data-y')).toBe('160')
  })

  it('connects nodes and cycles edge weights', () => {
    render(<Harness initial={emptyNetworkGraph()} />)
    addNodeAt(100, 80)
    addNodeAt(300, 120)

    fireEvent.click(screen.getByLabelText('Connect Edge'))
    fireEvent.click(screen.getByLabelText('Node 0'))
    fireEvent.click(screen.getByLabelText('Node 1'))

    expect(edges()).toHaveLength(1)
    expect(screen.getByLabelText('Edge 0 to 1 weight 1')).toBeTruthy()

    fireEvent.click(screen.getByLabelText('Edge 0 to 1 weight 1'))
    expect(screen.getByLabelText('Edge 0 to 1 weight 2')).toBeTruthy()
  })

  it('connects with shift-click without toggling the tool', () => {
    render(<Harness initial={emptyNetworkGraph()} />)
    addNodeAt(100, 80)
    addNodeAt(300, 120)

    fireEvent.click(screen.getByLabelText('Node 0'), { shiftKey: true })
    fireEvent.click(screen.getByLabelText('Node 1'), { shiftKey: true })

    expect(edges()).toHaveLength(1)
    expect(screen.getByLabelText('Edge 0 to 1 weight 1')).toBeTruthy()
  })

  it('changes the start endpoint with the start tool', () => {
    render(<Harness initial={emptyNetworkGraph()} />)
    addNodeAt(100, 80)
    addNodeAt(300, 120)

    fireEvent.click(screen.getByLabelText('Set start'))
    fireEvent.click(screen.getByLabelText('Node 1'))

    expect(
      screen.getByLabelText('Node 1').querySelector('circle')?.getAttribute('class'),
    ).toContain('stroke-emerald-700')
  })

  it('paints graph highlight roles on nodes', () => {
    const graph = networkPreset('diamond')
    const step = {
      state: { ...graph, distances: [0, 1, 1, 2] },
      highlights: { path: [0, 1], active: [2], frontier: [3] },
      counters: { comparisons: 0, writes: 0, visited: 0 },
      note: 'step',
    } as Step<GraphState>

    render(<NetworkView graph={graph} step={step} />)

    const circle = (id: number) =>
      screen.getByLabelText(`Node ${id}`).querySelector('circle')?.getAttribute('class')

    expect(circle(0)).toContain('fill-emerald-300')
    expect(circle(2)).toContain('fill-blue-400')
    expect(circle(3)).toContain('fill-amber-300')
  })

  it('hides editor controls and node interactions when read-only', () => {
    const graph = networkPreset('diamond')
    render(<NetworkView graph={graph} />)

    expect(screen.queryByLabelText('Connect Edge')).toBeNull()
    expect(screen.queryByLabelText('Set start')).toBeNull()
    expect(screen.queryByLabelText('Clear network')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Network tool' })).toBeNull()

    const node = screen.getByLabelText('Node 0')
    expect(node.getAttribute('role')).toBeNull()
    expect(node.getAttribute('class')).toBeNull()
  })
})
