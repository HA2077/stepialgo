// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ComplexityPanel } from '../components/ComplexityPanel'
import { PseudocodePanel } from '../components/PseudocodePanel'
import type { AlgorithmMeta } from '../data/registry'

const algorithm: AlgorithmMeta<unknown> = {
  id: 'bubble-sort',
  name: 'Bubble Sort',
  category: 'sorting',
  pyPath: 'python/sorting/bubble_sort.py',
  timeComplexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)' },
  spaceComplexity: 'O(1)',
  lectureNote: 'Large values bubble to the end.',
  pseudocode: ['for end from n - 1 down to 1:', '  swap neighbours'],
  generateInput: () => [],
}

const SOURCE = [
  'def run(arr: list[int]) -> list[dict]:',
  '    # keep a copy',
  '    data = arr.copy()',
  '    for i in range(len(data)):',
  '        if data[i] > 3:',
  '            print("swap", data[i])',
  '    return []',
].join('\n')

describe('ComplexityPanel', () => {
  afterEach(cleanup)

  it('prompts when no algorithm is selected', () => {
    render(<ComplexityPanel />)

    expect(
      screen.getByText('Select an algorithm to see its cost model.'),
    ).toBeDefined()
  })

  it('lists every complexity row and the lecture note', () => {
    render(<ComplexityPanel algorithm={algorithm} stepCount={91} />)

    for (const value of ['O(n)', 'O(n²)', 'O(1)']) {
      expect(screen.getAllByText(value).length).toBeGreaterThan(0)
    }
    expect(screen.getByText('Large values bubble to the end.')).toBeDefined()
    expect(screen.getByText('91 steps')).toBeDefined()
  })

  it('shows live counters when they are supplied', () => {
    render(
      <ComplexityPanel
        algorithm={algorithm}
        counters={{ comparisons: 12, writes: 4, visited: 0 }}
      />,
    )

    expect(screen.getByText('Live counters')).toBeDefined()
    expect(screen.getByText('12')).toBeDefined()
    expect(screen.getByText('4')).toBeDefined()
  })

  it('hides live counters when none are supplied', () => {
    render(<ComplexityPanel algorithm={algorithm} />)

    expect(screen.queryByText('Live counters')).toBeNull()
  })
})

describe('PseudocodePanel', () => {
  afterEach(cleanup)

  it('opens on the source when source code is available', () => {
    render(<PseudocodePanel sourceCode={SOURCE} pseudocode={algorithm.pseudocode} />)

    expect(screen.getByRole('button', { name: 'Source' })).toHaveProperty(
      'disabled',
      false,
    )
    expect(screen.getByLabelText('Python source')).toBeDefined()
  })

  it('switches to the lecture pseudocode', () => {
    render(<PseudocodePanel sourceCode={SOURCE} pseudocode={algorithm.pseudocode} />)

    fireEvent.click(screen.getByRole('button', { name: 'Pseudocode' }))

    expect(screen.getByLabelText('Lecture pseudocode')).toBeDefined()
    expect(screen.getByText('for end from n - 1 down to 1:')).toBeDefined()
  })

  it('highlights the active source line', () => {
    render(<PseudocodePanel sourceCode={SOURCE} pseudoLine={4} />)

    const active = document.querySelectorAll('[data-active="true"]')
    expect(active).toHaveLength(1)
    expect(active[0].getAttribute('data-line')).toBe('4')
    expect(screen.getByText('L4 / 7')).toBeDefined()
  })

  it('prints one row per source line', () => {
    render(<PseudocodePanel sourceCode={SOURCE} />)

    expect(document.querySelectorAll('[data-line]')).toHaveLength(7)
  })

  it('tokenizes comments, strings and keywords', () => {
    render(<PseudocodePanel sourceCode={SOURCE} />)

    const row = document.querySelector('[data-line="6"]')
    expect(row?.textContent).toContain('print')
    expect(row?.textContent).toContain('"swap"')
  })

  it('falls back to pseudocode when there is no source', () => {
    render(<PseudocodePanel pseudocode={algorithm.pseudocode} />)

    expect(screen.getByLabelText('Lecture pseudocode')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Source' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  it('disables the pseudocode toggle without lecture lines', () => {
    render(<PseudocodePanel sourceCode={SOURCE} />)

    expect(screen.getByRole('button', { name: 'Pseudocode' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  it('shows the python file name in source mode', () => {
    render(<PseudocodePanel sourceCode={SOURCE} pyPath="python/sorting/bubble_sort.py" />)

    expect(screen.getByText('bubble_sort.py')).toBeDefined()
  })

  it('keeps Complexity unsqueezed and scrolls only the source list', () => {
    const complexity = render(<ComplexityPanel algorithm={algorithm} />)
    expect(complexity.container.querySelector('section')?.className).toContain(
      'shrink-0',
    )
    cleanup()

    render(<PseudocodePanel sourceCode={SOURCE} pyPath={algorithm.pyPath} />)
    const list = screen.getByLabelText('Python source')
    expect(list.className).toContain('max-h-[min(36vh,280px)]')
    expect(list.className).toContain('overflow-auto')
    expect(screen.getByLabelText('Pseudocode').className).toContain(
      'shrink-0',
    )
  })
})
