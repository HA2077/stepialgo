// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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
  it('shows the brand and switches views', () => {
    const onViewChange = vi.fn()
    render(
      <Navbar
        view="visualizer"
        onViewChange={onViewChange}
        theme="dark"
        onToggleTheme={() => {}}
      />,
    )

    expect(screen.getByText(/Ste.*Algo/)).toBeTruthy()
    expect(
      screen.getByText(/^Python (loading|ready|unavailable)$/),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Race Mode' }))
    expect(onViewChange).toHaveBeenCalledWith('race')
  })

  it('labels the theme toggle for the next theme', () => {
    const onToggleTheme = vi.fn()
    render(
      <Navbar
        view="visualizer"
        onViewChange={() => {}}
        theme="dark"
        onToggleTheme={onToggleTheme}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(onToggleTheme).toHaveBeenCalledOnce()
  })
})

describe('AlgorithmPicker', () => {
  it('lists the algorithms of the active category', () => {
    render(
      <AlgorithmPicker
        category="sorting"
        onCategoryChange={() => {}}
        algorithmId="bubble-sort"
        onAlgorithmChange={() => {}}
      />,
    )

    expect(
      screen.getByRole('button', { name: /Bubble Sort/ }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', { name: /Merge Sort/ }),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Breadth|Depth|Dijkstra|A\* Search/ })).toBeNull()
  })

  it('selects the first algorithm of a new category', () => {
    const onCategoryChange = vi.fn()
    const onAlgorithmChange = vi.fn()
    render(
      <AlgorithmPicker
        category="sorting"
        onCategoryChange={onCategoryChange}
        algorithmId="bubble-sort"
        onAlgorithmChange={onAlgorithmChange}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: /Graph/ }))
    expect(onCategoryChange).toHaveBeenCalledWith('graph')
    expect(onAlgorithmChange).toHaveBeenCalledWith('bfs')
  })

  it('reports the chosen algorithm', () => {
    const onAlgorithmChange = vi.fn()
    render(
      <AlgorithmPicker
        category="sorting"
        onCategoryChange={() => {}}
        algorithmId="bubble-sort"
        onAlgorithmChange={onAlgorithmChange}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Insertion Sort/ }))
    expect(onAlgorithmChange).toHaveBeenCalledWith('insertion-sort')
  })
})

describe('PlaybackBar', () => {
  const baseProps = {
    currentIndex: 2,
    totalSteps: 5,
    isPlaying: false,
    speedMultiplier: 1,
    onPlayPause: () => {},
    onStepBack: () => {},
    onStepForward: () => {},
    onReset: () => {},
    onSeek: () => {},
    onSpeedChange: () => {},
  }

  it('wires every transport control', () => {
    const onPlayPause = vi.fn()
    const onStepBack = vi.fn()
    const onStepForward = vi.fn()
    const onReset = vi.fn()
    render(
      <PlaybackBar
        {...baseProps}
        onPlayPause={onPlayPause}
        onStepBack={onStepBack}
        onStepForward={onStepForward}
        onReset={onReset}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    fireEvent.click(screen.getByRole('button', { name: 'Step back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Step forward' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))

    expect(onPlayPause).toHaveBeenCalledOnce()
    expect(onStepBack).toHaveBeenCalledOnce()
    expect(onStepForward).toHaveBeenCalledOnce()
    expect(onReset).toHaveBeenCalledOnce()
    expect(screen.getByText('2 / 4')).toBeTruthy()
  })

  it('seeks and changes speed', () => {
    const onSeek = vi.fn()
    const onSpeedChange = vi.fn()
    render(
      <PlaybackBar
        {...baseProps}
        onSeek={onSeek}
        onSpeedChange={onSpeedChange}
      />,
    )

    fireEvent.change(screen.getByLabelText('Timeline'), {
      target: { value: '4' },
    })
    fireEvent.change(screen.getByLabelText('Playback speed'), {
      target: { value: '2' },
    })

    expect(onSeek).toHaveBeenCalledWith(4)
    expect(onSpeedChange).toHaveBeenCalledWith(2)
  })

  it('toggles sound through the sound module', () => {
    render(<PlaybackBar {...baseProps} />)

    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }))
    expect(screen.getByRole('button', { name: 'Unmute sound' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Unmute sound' }))
    expect(screen.getByRole('button', { name: 'Mute sound' })).toBeTruthy()
  })

  it('applies a speed preset from the quick row', () => {
    const onSpeedChange = vi.fn()
    render(<PlaybackBar {...baseProps} onSpeedChange={onSpeedChange} />)

    const presets = screen.getByRole('group', { name: 'Speed presets' })
    fireEvent.click(within(presets).getByRole('button', { name: 'Speed 2 times' }))

    expect(onSpeedChange).toHaveBeenCalledWith(2)
  })

  it('disables transport controls when there are no steps', () => {
    render(<PlaybackBar {...baseProps} currentIndex={0} totalSteps={0} />)

    expect(
      (screen.getByRole('button', { name: 'Play' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
    expect(
      (screen.getByLabelText('Timeline') as HTMLInputElement).disabled,
    ).toBe(true)
  })
})
