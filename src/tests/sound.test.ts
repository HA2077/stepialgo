// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type AudioWindow = Window & {
  AudioContext?: typeof AudioContext
  webkitAudioContext?: typeof AudioContext
}

const originalAudioContext = (window as AudioWindow).AudioContext

function clearAudioContexts() {
  delete (window as AudioWindow).AudioContext
  delete (window as AudioWindow).webkitAudioContext
}

function installMockAudioContext() {
  const oscillator = {
    type: 'sine' as OscillatorType,
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null as (() => void) | null,
  }

  const gain = {
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
  }

  const createOscillator = vi.fn(() => oscillator)
  const createGain = vi.fn(() => gain)
  const constructorSpy = vi.fn()

  class MockAudioContext {
    currentTime = 10
    state: AudioContextState = 'running'
    destination = {}
    createOscillator = createOscillator
    createGain = createGain
    resume = vi.fn(() => Promise.resolve())

    constructor() {
      constructorSpy()
    }
  }

  Object.defineProperty(window, 'AudioContext', {
    configurable: true,
    writable: true,
    value: MockAudioContext,
  })

  return { constructorSpy, createOscillator, oscillator, gain }
}

describe('sound', () => {
  beforeEach(() => {
    vi.resetModules()
    clearAudioContexts()
  })

  afterEach(() => {
    clearAudioContexts()
    if (originalAudioContext) {
      Object.defineProperty(window, 'AudioContext', {
        configurable: true,
        writable: true,
        value: originalAudioContext,
      })
    }
  })

  it('exits cleanly when AudioContext is unavailable', async () => {
    const { isMuted, playStepTone, setMuted } = await import('../core/sound')

    expect(isMuted()).toBe(false)
    expect(() => playStepTone(0.5)).not.toThrow()

    expect(() => setMuted(true)).not.toThrow()
    expect(isMuted()).toBe(true)
    expect(() => playStepTone(0.5)).not.toThrow()
  })

  it('plays a 550 Hz tone for toneValue 0.5 and mutes active output', async () => {
    const { constructorSpy, createOscillator, oscillator, gain } =
      installMockAudioContext()
    const { playStepTone, setMuted } = await import('../core/sound')

    expect(constructorSpy).not.toHaveBeenCalled()

    playStepTone(0.5, 120)

    expect(constructorSpy).toHaveBeenCalledTimes(1)
    expect(createOscillator).toHaveBeenCalledTimes(1)
    expect(oscillator.type).toBe('triangle')
    expect(oscillator.frequency.setValueAtTime).toHaveBeenCalledWith(550, 10)
    expect(oscillator.start).toHaveBeenCalledWith(10)
    expect(oscillator.stop).toHaveBeenCalledTimes(1)
    expect(oscillator.stop.mock.calls[0]?.[0]).toBeCloseTo(10.12)

    const envelope = gain.gain.exponentialRampToValueAtTime.mock.calls
    expect(envelope[0]?.[0]).toBe(0.15)
    expect(envelope[0]?.[1]).toBeCloseTo(10.01)
    expect(envelope[1]?.[0]).toBe(0.0001)
    expect(envelope[1]?.[1]).toBeCloseTo(10.12)

    setMuted(true)

    expect(oscillator.stop).toHaveBeenCalledTimes(2)
    playStepTone(0.5)
    expect(createOscillator).toHaveBeenCalledTimes(1)
  })

  it('ignores undefined tone values', async () => {
    const { constructorSpy, createOscillator } = installMockAudioContext()
    const { playStepTone } = await import('../core/sound')

    playStepTone(undefined)

    expect(constructorSpy).not.toHaveBeenCalled()
    expect(createOscillator).not.toHaveBeenCalled()
  })
})
