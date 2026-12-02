import { describe, expect, it } from 'vitest'
import {
  isGraphState,
  isQueensState,
  isSearchState,
  isSortState,
} from '../core/visualizerData'

describe('state guards', () => {
  it('accepts a graph state with nodes, edges and distances', () => {
    const state = {
      nodes: [{ id: 0, x: 0, y: 0 }],
      edges: [{ from: 0, to: 1, weight: 1 }],
      distances: [0, -1],
      start: 0,
      end: 1,
    }

    expect(isGraphState(state)).toBe(true)
  })

  it('rejects a graph state that is missing distances', () => {
    const state = {
      nodes: [{ id: 0, x: 0, y: 0 }],
      edges: [],
      start: 0,
      end: 1,
    }

    expect(isGraphState(state)).toBe(false)
  })

  it('rejects primitive values as graph states', () => {
    expect(isGraphState([1, 2, 3])).toBe(false)
    expect(isGraphState(null)).toBe(false)
    expect(isGraphState('graph')).toBe(false)
  })

  it('accepts a queens state', () => {
    expect(isQueensState({ n: 4, queens: [1, 3, 0, 2] })).toBe(true)
    expect(isQueensState({ n: 4, queens: [-1, -1, -1, -1] })).toBe(true)
  })

  it('rejects a queens state with non-numeric columns', () => {
    expect(isQueensState({ n: 4, queens: ['a', 'b'] })).toBe(false)
    expect(isQueensState({ queens: [] })).toBe(false)
  })

  it('keeps the sort and search guards working', () => {
    expect(isSortState({ array: [1, 2] })).toBe(true)
    expect(isSortState([1, 2])).toBe(false)
    expect(isSearchState([1, 2])).toBe(true)
    expect(isSearchState(['a'])).toBe(false)
  })
})
