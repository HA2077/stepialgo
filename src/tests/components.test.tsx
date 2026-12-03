// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AlgorithmPicker } from '../components/AlgorithmPicker'
import { InputControls } from '../components/InputControls'
import { Navbar } from '../components/Navbar'
import { PlaybackBar } from '../components/PlaybackBar'
import { setMuted } from '../core/sound'
import type { SortState, Step } from '../core/types'
import {
  parseCustomInput,
  parseTargetInput,
} from '../core/visualizerData'
import { BarsView } from '../renderers/BarsView'
import { CellsView } from '../renderers/CellsView'

afterEach(() => {
  cleanup()
  setMuted(false)
})

describe('Navbar', () => {
  it('switches views, themes, and shows the runtime status', () => {
    const onViewChange = vi.fn()
    const onToggleTheme = vi.fn()

    render(
      <Navbar
        view="visualizer"
        onViewChange={onViewChange}
        theme="dark"
        onToggleTheme={onToggleTheme}
      />,
    )

    expect(screen.getByText('Beta')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Race Mode' }))
    expect(onViewChange).toHaveBeenCalledWith('race')

    fireEvent.click(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    )
    expect(onToggleTheme).toHaveBeenCalledTimes(1)

    expect(screen.getByRole('status').textContent).toMatch(/Python/)
  })
})

describe('AlgorithmPicker', () => {
  it('drives category and algorithm selection from the registry', () => {
    const onCategoryChange = vi.fn()
    const onAlgorithmChange = vi.fn()

    render(
      <AlgorithmPicker
        category="sorting"
        algorithmId="bubble-sort"
        onCategoryChange={onCategoryChange}
        onAlgorithmChange={onAlgorithmChange}
      />,
    )

    expect(
      screen.getByRole('button', { name: /Bubble Sort/ }).getAttribute(
        'aria-pressed',
      ),
    ).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Searching' }))
    expect(onCategoryChange).toHaveBeenCalledWith('searching')

    cleanup()
    render(
      <AlgorithmPicker
        category="searching"
        algorithmId="binary-search"
        onCategoryChange={onCategoryChange}
        onAlgorithmChange={onAlgorithmChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Linear Search/ }))
    expect(onAlgorithmChange).toHaveBeenCalledWith('linear-search')
  })
})

describe('BarsView', () => {
  function makeStep(
    array: number[],
    highlights: Step<SortState>['highlights'] = {},
    auxiliary?: number[],
  ): Step<SortState> {
    return {
      state: auxiliary ? { array, auxiliary } : { array },
      highlights,
      counters: { comparisons: 0, writes: 0, visited: 0 },
      note: 'step',
    }
  }

  it('labels small arrays but hides labels for 80 bars', () => {
    const small = render(<BarsView step={makeStep([10, 3, 7, 1])} />)
    expect(small.container.textContent).toContain('10')
    expect(small.container.textContent).toContain('1')

    cleanup()
    const large = render(
      <BarsView step={makeStep(Array.from({ length: 80 }, (_, i) => i + 1))} />,
    )
    expect(large.container.textContent).toBe('')
    expect(large.container.querySelectorAll('[role="img"]')).toHaveLength(1)
  })

  it('gives each highlight role a distinct bar color', () => {
    const { container } = render(
      <BarsView
        step={makeStep([5, 5, 5, 5, 5], {
          swap: [0],
          active: [1],
          compare: [2],
          sorted: [3],
          range: [4],
        })}
      />,
    )
    const columns = container.querySelector('[role="img"]')?.children ?? []
    const bars = Array.from(columns).map((column) =>
      column.querySelector('div[aria-hidden="true"]'),
    )
    expect(bars[0]?.className).toContain('bg-rose-600')
    expect(bars[1]?.className).toContain('bg-emerald-700')
    expect(bars[2]?.className).toContain('bg-amber-500')
    expect(bars[3]?.className).toContain('bg-emerald-600')
    expect(bars[4]?.className).toContain('bg-emerald-50')
  })

  it('renders an aligned auxiliary row when present', () => {
    render(<BarsView step={makeStep([4, 2, 3], {}, [0, 1, 2, 5])} />)
    expect(screen.getByRole('img', { name: /Auxiliary values/ })).toBeTruthy()
    const row = screen.getByRole('img', { name: /Auxiliary values/ })
    expect(row.children).toHaveLength(4)
  })
})

describe('CellsView', () => {
  function makeStep(
    values: number[],
    highlights: Step<number[]>['highlights'] = {},
  ): Step<number[]> {
    return {
      state: values,
      highlights,
      counters: { comparisons: 0, writes: 0, visited: 0 },
      note: 'step',
    }
  }

  it('shows the target badge, indices, and values', () => {
    const { container } = render(
      <CellsView step={makeStep([4, 2, 7])} target={7} />,
    )

    expect(container.textContent).toContain('Target')
    expect(container.textContent).toContain('7')
    expect(container.textContent).toContain('3 cells')
    expect(container.textContent).toContain('0')
    expect(container.textContent).toContain('1')
    expect(container.textContent).toContain('2')
  })

  it('gives priority to path, active, visited, then range highlights', () => {
    const { container } = render(
      <CellsView
        step={makeStep([4, 2, 7, 9], {
          range: [0, 1, 2, 3],
          visited: [0],
          active: [1],
          path: [2],
        })}
        target={7}
      />,
    )
    const cells = container.querySelectorAll(
      '[role="img"] > div > div[aria-hidden="true"]',
    )

    expect(cells[0].className).toContain('line-through')
    expect(cells[1].className).toContain('bg-emerald-50')
    expect(cells[2].className).toContain('ring-1')
    expect(cells[3].className).toContain('bg-emerald-50/60')
  })

  it('handles an empty array', () => {
    render(<CellsView step={makeStep([])} target={3} />)
    expect(screen.getByText('Empty array')).toBeTruthy()
  })
})

describe('InputControls', () => {
  it('applies presets, size, custom numbers, and clear', () => {
    const handlers = {
      onCaseChange: vi.fn(),
      onSizeChange: vi.fn(),
      onCustomInputChange: vi.fn(),
      onApplyCustom: vi.fn(),
      onClear: vi.fn(),
    }
    render(
      <InputControls
        caseType="random"
        size={12}
        customInput="10, 3, 7, 1"
        {...handlers}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Worst Case' }))
    expect(handlers.onCaseChange).toHaveBeenCalledWith('worst')

    fireEvent.change(screen.getByRole('slider', { name: 'Array size' }), {
      target: { value: '80' },
    })
    expect(handlers.onSizeChange).toHaveBeenCalledWith(80)

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(handlers.onApplyCustom).toHaveBeenCalledWith([10, 3, 7, 1])

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(handlers.onClear).toHaveBeenCalledTimes(1)
    expect(screen.queryByLabelText('Target')).toBeNull()
  })

  it('requires an explicit integer target for searching', () => {
    const handlers = {
      onCaseChange: vi.fn(),
      onSizeChange: vi.fn(),
      onCustomInputChange: vi.fn(),
      onTargetInputChange: vi.fn(),
      onApplyCustom: vi.fn(),
      onClear: vi.fn(),
    }
    const view = render(
      <InputControls
        caseType="random"
        size={12}
        customInput="10, 3, 7, 1"
        showTarget
        targetInput=""
        {...handlers}
      />,
    )

    expect(screen.getByLabelText('Target')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(handlers.onApplyCustom).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toMatch(/target integer/i)

    view.rerender(
      <InputControls
        caseType="random"
        size={12}
        customInput="10, 3, 7, 1"
        showTarget
        targetInput="7"
        {...handlers}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(handlers.onApplyCustom).toHaveBeenCalledWith([10, 3, 7, 1], 7)

    view.rerender(
      <InputControls
        caseType="random"
        size={12}
        customInput="10, 3, 7, 1"
        showTarget
        targetInput="abc"
        {...handlers}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(handlers.onApplyCustom).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alert').textContent).toMatch(/whole number/)

    expect(parseTargetInput('10000').value).toBe(999)
    expect(parseTargetInput('-5000').value).toBe(-999)
    expect(parseTargetInput('2.5').error).toMatch(/whole number/)
  })

  it('caps custom input safely and reports invalid text', () => {
    expect(parseCustomInput('10, 3, 7, 1').values).toEqual([10, 3, 7, 1])
    expect(parseCustomInput('5000, -4, x, 2.9')).toEqual({
      values: [999, 0, 2],
      error: 'Use numbers separated by commas.',
    })

    const capped = parseCustomInput(
      Array.from({ length: 100 }, () => '1').join(', '),
    )
    expect(capped.values).toHaveLength(80)
    expect(capped.error).toMatch(/first 80/)

    render(
      <InputControls
        caseType="random"
        size={12}
        customInput="abc"
        onCaseChange={vi.fn()}
        onSizeChange={vi.fn()}
        onCustomInputChange={vi.fn()}
        onApplyCustom={vi.fn()}
        onClear={vi.fn()}
      />,
    )
    expect(screen.getByRole('alert').textContent).toMatch(/numbers/)
  })
})

describe('PlaybackBar', () => {
  it('wires transport, timeline, speed, and mute controls', () => {
    const handlers = {
      onPlayPause: vi.fn(),
      onStepBack: vi.fn(),
      onStepForward: vi.fn(),
      onReset: vi.fn(),
      onSeek: vi.fn(),
      onSpeedChange: vi.fn(),
    }

    render(
      <PlaybackBar
        currentIndex={2}
        totalSteps={5}
        isPlaying={false}
        speedMultiplier={1}
        {...handlers}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    fireEvent.click(screen.getByRole('button', { name: 'Step back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Step forward' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(handlers.onPlayPause).toHaveBeenCalledTimes(1)
    expect(handlers.onStepBack).toHaveBeenCalledTimes(1)
    expect(handlers.onStepForward).toHaveBeenCalledTimes(1)
    expect(handlers.onReset).toHaveBeenCalledTimes(1)

    fireEvent.change(screen.getByRole('slider', { name: 'Timeline' }), {
      target: { value: '4' },
    })
    expect(handlers.onSeek).toHaveBeenCalledWith(4)

    fireEvent.change(
      screen.getByRole('combobox', { name: 'Playback speed' }),
      { target: { value: '2' } },
    )
    expect(handlers.onSpeedChange).toHaveBeenCalledWith(2)

    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }))
    expect(
      screen.getByRole('button', { name: 'Unmute sound' }).getAttribute(
        'aria-pressed',
      ),
    ).toBe('true')
  })

  it('disables playback controls when there are no steps', () => {
    render(
      <PlaybackBar
        currentIndex={0}
        totalSteps={0}
        isPlaying={false}
        speedMultiplier={1}
        onPlayPause={vi.fn()}
        onStepBack={vi.fn()}
        onStepForward={vi.fn()}
        onReset={vi.fn()}
        onSeek={vi.fn()}
        onSpeedChange={vi.fn()}
      />,
    )

    for (const name of ['Reset', 'Step back', 'Play', 'Step forward']) {
      expect(
        (screen.getByRole('button', { name }) as HTMLButtonElement).disabled,
      ).toBe(true)
    }
    expect(
      (screen.getByRole('slider', { name: 'Timeline' }) as HTMLInputElement)
        .disabled,
    ).toBe(true)
    expect(
      (
        screen.getByRole('combobox', {
          name: 'Playback speed',
        }) as HTMLSelectElement
      ).disabled,
    ).toBe(true)
  })
})
