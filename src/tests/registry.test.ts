import { describe, expect, it } from 'vitest'
import type {
  AlgorithmCategory,
  GraphInput,
  InputCaseType,
} from '../core/types'
import {
  ALGORITHMS,
  getAlgorithmById,
  getAlgorithmsByCategory,
} from '../data/registry'
import type { QueensInput, SearchInput } from '../data/registry'

function requireAlgorithm(id: string) {
  const algorithm = getAlgorithmById(id)
  if (!algorithm) throw new Error(`Missing algorithm: ${id}`)
  return algorithm
}

describe('algorithm registry', () => {
  it('looks up metadata by id', () => {
    const algorithm = requireAlgorithm('insertion-sort')

    expect(algorithm).toMatchObject({
      id: 'insertion-sort',
      name: 'Insertion Sort',
      category: 'sorting',
      pyPath: 'python/sorting/insertion_sort.py',
      timeComplexity: {
        best: 'O(n)',
        average: 'O(n²)',
        worst: 'O(n²)',
      },
      spaceComplexity: 'O(1)',
    })
    expect(algorithm.pseudocode.length).toBeGreaterThan(0)
    expect(algorithm.lectureNote.length).toBeGreaterThan(0)

    expect(getAlgorithmById('not-an-algorithm')).toBeUndefined()
  })

  it('filters algorithms by category', () => {
    const expectedCounts: Record<AlgorithmCategory, number> = {
      sorting: 6,
      searching: 3,
      graph: 4,
      backtracking: 1,
      esoteric: 4,
    }

    for (const [category, count] of Object.entries(expectedCounts) as [
      AlgorithmCategory,
      number,
    ][]) {
      const algorithms = getAlgorithmsByCategory(category)
      expect(algorithms).toHaveLength(count)
      expect(algorithms.every((algorithm) => algorithm.category === category))
        .toBe(true)
    }
  })

  it('keeps registration entries valid and unique', () => {
    const ids = new Set<string>()

    for (const algorithm of ALGORITHMS) {
      expect(ids.has(algorithm.id)).toBe(false)
      ids.add(algorithm.id)
      expect(algorithm.pyPath).toMatch(/^python\/.+\.py$/)
      expect(algorithm.timeComplexity.best.length).toBeGreaterThan(0)
      expect(algorithm.timeComplexity.average.length).toBeGreaterThan(0)
      expect(algorithm.timeComplexity.worst.length).toBeGreaterThan(0)
      expect(algorithm.spaceComplexity.length).toBeGreaterThan(0)
      expect(algorithm.pseudocode.length).toBeGreaterThan(0)
    }
  })

  it('generates inputs for every algorithm and case', () => {
    const caseTypes: InputCaseType[] = ['random', 'best', 'worst']

    for (const algorithm of ALGORITHMS) {
      for (const caseType of caseTypes) {
        expect(() => algorithm.generateInput(caseType, 8)).not.toThrow()
      }
    }
  })

  it('generates expected shape for each visualizer family', () => {
    const sortBest = requireAlgorithm('insertion-sort').generateInput('best', 5)
    const sortWorst = requireAlgorithm('insertion-sort').generateInput(
      'worst',
      5,
    )
    expect(sortBest).toEqual([1, 2, 3, 4, 5])
    expect(sortWorst).toEqual([5, 4, 3, 2, 1])

    const quickBest = requireAlgorithm('quick-sort').generateInput('best', 7)
    const quickWorst = requireAlgorithm('quick-sort').generateInput('worst', 7)
    expect(quickBest).toEqual([4, 2, 1, 3, 6, 5, 7])
    expect(quickWorst).toEqual([1, 2, 3, 4, 5, 6, 7])

    const searchBest = requireAlgorithm('binary-search').generateInput(
      'best',
      7,
    ) as SearchInput
    const searchWorst = requireAlgorithm('binary-search').generateInput(
      'worst',
      7,
    ) as SearchInput
    expect(searchBest).toEqual({ array: [1, 2, 3, 4, 5, 6, 7], target: 4 })
    expect(searchWorst).toEqual({
      array: [1, 2, 3, 4, 5, 6, 7],
      target: 8,
    })

    const linearWorst = requireAlgorithm('linear-search').generateInput(
      'worst',
      7,
    ) as SearchInput
    expect(linearWorst.array).not.toContain(linearWorst.target)

    const graphBest = requireAlgorithm('bfs').generateInput(
      'best',
      6,
    ) as GraphInput
    expect(graphBest.nodes).toHaveLength(6)
    expect(graphBest.start).toBe(0)
    expect(graphBest.end).toBe(5)
    expect(graphBest.edges).toContainEqual({ from: 0, to: 5, weight: 1 })

    const queens = requireAlgorithm('n-queens')
    expect(queens.generateInput('random', 2)).toEqual({ n: 4 } satisfies QueensInput)
    expect(queens.generateInput('random', 9)).toEqual({ n: 8 } satisfies QueensInput)
  })
})
