// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BASE_STEP_INTERVAL_MS, useStepPlayer } from '../core/useStepPlayer'
import type { Step } from '../core/types'

function makeSteps(count: number): Step<number>[] {
  return Array.from({ length: count }, (_, index) => ({
    state: index,
    highlights: {},
    counters: { comparisons: 0, writes: 0, visited: 0 },
    note: `step ${index}`,
  }))
}

describe('useStepPlayer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('clamps seekTo and pauses on the last step', () => {
    const steps = makeSteps(3)
    const { result } = renderHook(() => useStepPlayer(steps))

    act(() => result.current.seekTo(-5))
    expect(result.current.currentIndex).toBe(0)

    act(() => result.current.seekTo(99))
    expect(result.current.currentIndex).toBe(2)
    expect(result.current.isPlaying).toBe(false)
  })

  it('advances and auto-pauses at the last step', () => {
    const steps = makeSteps(3)
    const { result } = renderHook(() => useStepPlayer(steps))

    act(() => result.current.play())
    expect(result.current.isPlaying).toBe(true)

    act(() => vi.advanceTimersByTime(BASE_STEP_INTERVAL_MS))
    expect(result.current.currentIndex).toBe(1)
    expect(result.current.isPlaying).toBe(true)

    act(() => vi.advanceTimersByTime(BASE_STEP_INTERVAL_MS))
    expect(result.current.currentIndex).toBe(2)
    expect(result.current.isPlaying).toBe(false)

    act(() => vi.advanceTimersByTime(BASE_STEP_INTERVAL_MS))
    expect(result.current.currentIndex).toBe(2)
  })

  it('resets to the first step and pauses', () => {
    const steps = makeSteps(3)
    const { result } = renderHook(() => useStepPlayer(steps))

    act(() => result.current.seekTo(1))
    act(() => result.current.play())
    expect(result.current.isPlaying).toBe(true)

    act(() => result.current.reset())
    expect(result.current.currentIndex).toBe(0)
    expect(result.current.isPlaying).toBe(false)
  })

  it('resets when the steps array reference changes', () => {
    const { result, rerender } = renderHook(
      ({ steps }: { steps: Step<number>[] }) => useStepPlayer(steps),
      { initialProps: { steps: makeSteps(3) } },
    )

    act(() => result.current.seekTo(1))
    act(() => result.current.play())
    expect(result.current.isPlaying).toBe(true)

    rerender({ steps: makeSteps(4) })
    expect(result.current.currentIndex).toBe(0)
    expect(result.current.isPlaying).toBe(false)
  })

  it('applies speed changes to running playback', () => {
    const steps = makeSteps(3)
    const { result } = renderHook(() => useStepPlayer(steps))

    act(() => result.current.play())
    act(() => vi.advanceTimersByTime(BASE_STEP_INTERVAL_MS))
    expect(result.current.currentIndex).toBe(1)

    act(() => result.current.setSpeed(2))
    act(() => vi.advanceTimersByTime(BASE_STEP_INTERVAL_MS / 2))
    expect(result.current.currentIndex).toBe(2)
    expect(result.current.isPlaying).toBe(false)
  })

  it('handles keyboard shortcuts and ignores text fields', () => {
    const steps = makeSteps(3)
    const { result } = renderHook(() => useStepPlayer(steps))

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
    })
    expect(result.current.isPlaying).toBe(true)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
    })
    expect(result.current.currentIndex).toBe(1)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }))
    })
    expect(result.current.currentIndex).toBe(0)

    act(() => result.current.pause())
    expect(result.current.isPlaying).toBe(false)

    for (const tagName of ['input', 'textarea']) {
      const field = document.createElement(tagName)
      document.body.append(field)
      act(() => {
        field.dispatchEvent(
          new KeyboardEvent('keydown', { code: 'Space', bubbles: true }),
        )
      })
      expect(result.current.isPlaying).toBe(false)
      field.remove()
    }
  })

  it('defers Space to focused buttons and form controls', () => {
    const steps = makeSteps(3)
    const { result } = renderHook(() => useStepPlayer(steps))

    const button = document.createElement('button')
    const select = document.createElement('select')
    document.body.append(button, select)

    act(() => {
      button.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'Space', bubbles: true }),
      )
    })
    expect(result.current.isPlaying).toBe(false)

    act(() => {
      button.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true }),
      )
    })
    expect(result.current.currentIndex).toBe(1)

    act(() => {
      select.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'ArrowLeft', bubbles: true }),
      )
    })
    expect(result.current.currentIndex).toBe(1)

    button.remove()
    select.remove()
  })

  it('reports the current step through onStepChange', () => {
    const steps = makeSteps(3)
    const onStepChange = vi.fn()
    const { result } = renderHook(() => useStepPlayer(steps, onStepChange))

    expect(onStepChange).toHaveBeenLastCalledWith(steps[0])

    act(() => result.current.seekTo(1))
    expect(onStepChange).toHaveBeenLastCalledWith(steps[1])
  })
})
