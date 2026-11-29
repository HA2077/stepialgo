type AudioContextConstructor = typeof AudioContext

let audioContext: AudioContext | null = null
let muted = false
const activeOscillators = new Set<OscillatorNode>()

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null

  if (audioContext?.state === 'closed') audioContext = null
  if (audioContext) return audioContext

  const AudioContextCtor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: AudioContextConstructor })
      .webkitAudioContext
  if (!AudioContextCtor) return null

  try {
    audioContext = new AudioContextCtor()
  } catch {
    audioContext = null
  }

  return audioContext
}

function resumeContext(context: AudioContext) {
  if (context.state !== 'suspended' || typeof context.resume !== 'function') return

  try {
    void context.resume().catch(() => {})
  } catch {
    // Older/mock implementations may not return a promise.
  }
}

function unlockAudio() {
  const context = getAudioContext()
  if (context) resumeContext(context)
}

function registerUnlockListeners() {
  if (typeof window === 'undefined') return

  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true)
    window.removeEventListener('keydown', unlock, true)
    unlockAudio()
  }

  window.addEventListener('pointerdown', unlock, { capture: true, once: true })
  window.addEventListener('keydown', unlock, { capture: true, once: true })
}

registerUnlockListeners()

export function isMuted(): boolean {
  return muted
}

function stopActiveOscillators() {
  for (const oscillator of activeOscillators) {
    try {
      oscillator.stop()
    } catch {
      // Already stopped.
    }
  }
  activeOscillators.clear()
}

export function setMuted(nextMuted: boolean): void {
  muted = nextMuted

  if (muted) {
    stopActiveOscillators()
    return
  }

  if (audioContext?.state === 'suspended') resumeContext(audioContext)
}

export function playStepTone(toneValue?: number, durationMs = 120): void {
  if (toneValue === undefined || muted || !Number.isFinite(toneValue)) return

  const context = getAudioContext()
  if (!context) return

  resumeContext(context)

  const duration = Number.isFinite(durationMs)
    ? Math.max(0.02, durationMs / 1000)
    : 0.12
  const clampedTone = Math.min(1, Math.max(0, toneValue))
  const frequency = 200 + clampedTone * 700
  const now = context.currentTime
  const attack = Math.min(0.01, duration / 3)
  const peakGain = 0.15
  const silence = 0.0001

  try {
    const oscillator = context.createOscillator()
    const gain = context.createGain()

    oscillator.type = 'triangle'
    oscillator.frequency.setValueAtTime(frequency, now)

    gain.gain.setValueAtTime(silence, now)
    gain.gain.exponentialRampToValueAtTime(peakGain, now + attack)
    gain.gain.exponentialRampToValueAtTime(silence, now + duration)

    oscillator.connect(gain)
    gain.connect(context.destination)

    activeOscillators.add(oscillator)
    oscillator.onended = () => {
      activeOscillators.delete(oscillator)
      oscillator.disconnect()
      gain.disconnect()
    }

    oscillator.start(now)
    oscillator.stop(now + duration)
  } catch {
    // Audio is non-critical; unsupported contexts must not break the app.
  }
}
