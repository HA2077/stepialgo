// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { QueensState, Step } from '../core/types'
import { BoardView } from '../renderers/BoardView'

function step(partial: Partial<Step<QueensState>> & { state: QueensState }): Step<QueensState> {
  return {
    highlights: {},
    counters: { comparisons: 0, writes: 0, visited: 0 },
    note: 'board',
    ...partial,
  }
}

function squares() {
  return Array.from(document.querySelectorAll('[data-cell-index]'))
}

describe('BoardView', () => {
  afterEach(cleanup)

  it('renders one square per board position', () => {
    render(<BoardView step={step({ state: { n: 4, queens: [-1, -1, -1, -1] } })} />)

    expect(squares()).toHaveLength(16)
    expect(screen.getByLabelText('Empty square, row 1, column 1')).toBeDefined()
    expect(screen.getByLabelText('Empty square, row 4, column 4')).toBeDefined()
    expect(screen.getByText('0 of 4 queens placed')).toBeDefined()
  })

  it('renders a board from the size alone when there is no step yet', () => {
    render(<BoardView n={6} />)

    expect(squares()).toHaveLength(36)
    expect(screen.getByText('6 × 6 board')).toBeDefined()
  })

  it('prompts for a size on an empty board', () => {
    render(<BoardView step={step({ state: { n: 0, queens: [] } })} />)

    expect(screen.getByText('Choose a board size to start.')).toBeDefined()
    expect(squares()).toHaveLength(0)
  })

  it('places queen glyphs where the state says', () => {
    render(<BoardView step={step({ state: { n: 4, queens: [1, -1, -1, -1] } })} />)

    expect(screen.getByLabelText('Queen, row 1, column 2')).toBeDefined()
    expect(screen.getByText('1 of 4 queens placed')).toBeDefined()
    expect(screen.getAllByLabelText(/Queen, row 1, column 2/)).toHaveLength(1)
  })

  it('maps every highlight role onto its square', () => {
    const view = render(
      <BoardView
        step={step({
          state: { n: 4, queens: [-1, -1, -1, -1] },
          highlights: { active: [5], visited: [6], swap: [9] },
        })}
      />,
    )

    const states = squares().map((square) => square.getAttribute('data-state'))
    expect(states[5]).toBe('candidate')
    expect(states[6]).toBe('threatened')
    expect(states[9]).toBe('removed')

    view.rerender(
      <BoardView
        step={step({
          state: { n: 4, queens: [1, 3, 0, 2] },
          highlights: { path: [1, 7, 8, 14] },
        })}
      />,
    )

    const solved = squares().map((square) => square.getAttribute('data-state'))
    expect(solved[1]).toBe('solved')
    expect(solved[7]).toBe('solved')
    expect(solved[8]).toBe('solved')
    expect(solved[14]).toBe('solved')
    expect(solved.filter((state) => state === 'solved')).toHaveLength(4)
  })

  it('keeps a placed queen visible while its square is a candidate', () => {
    render(
      <BoardView
        step={step({
          state: { n: 4, queens: [1, -1, -1, -1] },
          highlights: { active: [1], visited: [4, 5, 6] },
        })}
      />,
    )

    const states = squares().map((square) => square.getAttribute('data-state'))
    expect(states[1]).toBe('candidate-queen')
    expect(screen.getByLabelText('Queen, candidate square, row 1, column 2')).toBeDefined()
    expect(screen.getByLabelText('Threatened square, row 2, column 2')).toBeDefined()
  })

  it('marks every placed queen once the final path is complete', () => {
    render(
      <BoardView
        step={step({
          state: { n: 4, queens: [1, 3, 0, 2] },
          highlights: { path: [1, 7, 8, 14] },
        })}
      />,
    )

    expect(screen.getByLabelText('Solved queen, row 1, column 2')).toBeDefined()
    expect(screen.getByText('4 of 4 queens placed')).toBeDefined()
  })

  it('alternates light and dark squares', () => {
    render(<BoardView n={2} />)

    const states = squares().map((square) => square.getAttribute('data-state'))
    expect(states).toEqual(['light', 'dark', 'dark', 'light'])
  })
})
