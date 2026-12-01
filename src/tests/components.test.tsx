// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AlgorithmPicker } from '../components/AlgorithmPicker'
import { Navbar } from '../components/Navbar'
import { PlaybackBar } from '../components/PlaybackBar'
import { setMuted } from '../core/sound'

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
