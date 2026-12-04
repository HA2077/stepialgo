import { useState } from 'react'
import { isMuted, setMuted } from '../core/sound'

interface PlaybackBarProps {
  currentIndex: number
  totalSteps: number
  isPlaying: boolean
  speedMultiplier: number
  onPlayPause: () => void
  onStepBack: () => void
  onStepForward: () => void
  onReset: () => void
  onSeek: (index: number) => void
  onSpeedChange: (speed: number) => void
}

const SPEEDS = [0.25, 0.5, 1, 2, 4]

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-stone-900'

const control = `flex h-8 w-8 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-600 transition-colors duration-150 hover:border-stone-300 hover:bg-stone-50 hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-35 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-100 ${focusRing}`

function PlayIcon({ isPlaying }: { isPlaying: boolean }) {
  return isPlaying ? (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
      <rect x="7" y="5" width="3.5" height="14" rx="0.75" />
      <rect x="13.5" y="5" width="3.5" height="14" rx="0.75" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.87l10-6.5a1 1 0 0 0 0-1.74l-10-6.5A1 1 0 0 0 8 5.5Z" />
    </svg>
  )
}

function StepIcon({ direction }: { direction: 'back' | 'forward' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`h-3.5 w-3.5 ${direction === 'back' ? 'rotate-180' : ''}`}
    >
      <path d="M6 5.5v13a1 1 0 0 0 1.6.8l8-6.5a1 1 0 0 0 0-1.6l-8-6.5A1 1 0 0 0 6 5.5Z" />
      <rect x="16.5" y="5" width="2" height="14" rx="0.5" />
    </svg>
  )
}

function ResetIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
    >
      <path d="M4 5v5h5" />
      <path d="M4.6 13a7.5 7.5 0 1 0 1.7-6.4L4 10" />
    </svg>
  )
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
    >
      <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" />
      {muted ? (
        <path d="m16 9 5 6M21 9l-5 6" />
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
        </>
      )}
    </svg>
  )
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="rounded border border-stone-300 px-1 py-0.5 font-mono text-[9px] leading-none text-stone-500 dark:border-stone-700 dark:text-stone-400">
      {children}
    </kbd>
  )
}

export function PlaybackBar({
  currentIndex,
  totalSteps,
  isPlaying,
  speedMultiplier,
  onPlayPause,
  onStepBack,
  onStepForward,
  onReset,
  onSeek,
  onSpeedChange,
}: PlaybackBarProps) {
  const [muted, setMutedState] = useState(() => isMuted())
  const hasSteps = totalSteps > 0
  const lastIndex = Math.max(0, totalSteps - 1)
  const atStart = currentIndex <= 0
  const atEnd = !hasSteps || currentIndex >= lastIndex

  function toggleMute() {
    const next = !muted
    setMuted(next)
    setMutedState(next)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label="Reset"
          onClick={onReset}
          disabled={!hasSteps}
          className={control}
        >
          <ResetIcon />
        </button>
        <button
          type="button"
          aria-label="Step back"
          onClick={onStepBack}
          disabled={!hasSteps || atStart}
          className={control}
        >
          <StepIcon direction="back" />
        </button>
        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          aria-pressed={isPlaying}
          onClick={onPlayPause}
          disabled={totalSteps <= 1}
          className={`flex h-9 w-9 items-center justify-center rounded-md bg-emerald-700 text-white transition-colors duration-150 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-emerald-400 dark:text-stone-950 dark:hover:bg-emerald-300 ${focusRing}`}
        >
          <PlayIcon isPlaying={isPlaying} />
        </button>
        <button
          type="button"
          aria-label="Step forward"
          onClick={onStepForward}
          disabled={!hasSteps || atEnd}
          className={control}
        >
          <StepIcon direction="forward" />
        </button>

        <div className="order-last flex w-full min-w-0 items-center gap-3 sm:order-none sm:w-auto sm:flex-1">
          <input
            type="range"
            aria-label="Timeline"
            min={0}
            max={lastIndex}
            step={1}
            value={currentIndex}
            onChange={(event) => onSeek(Number(event.target.value))}
            disabled={!hasSteps}
            className={`h-1 w-full cursor-pointer accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-35 dark:accent-emerald-400 ${focusRing}`}
          />
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-stone-500 dark:text-stone-400">
            {String(hasSteps ? currentIndex + 1 : 0).padStart(2, '0')} /{' '}
            {String(totalSteps).padStart(2, '0')}
          </span>
        </div>

        <label className="flex items-center gap-1.5">
          <span className="sr-only">Playback speed</span>
          <select
            value={speedMultiplier}
            onChange={(event) => onSpeedChange(Number(event.target.value))}
            disabled={!hasSteps}
            className={`h-8 rounded-md border border-stone-200 bg-white px-2 font-mono text-[11px] tabular-nums text-stone-700 disabled:cursor-not-allowed disabled:opacity-35 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 ${focusRing}`}
          >
            {SPEEDS.map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          aria-pressed={muted}
          onClick={toggleMute}
          className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors duration-150 ${focusRing} ${
            muted
              ? 'border-emerald-700/30 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300'
              : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300 hover:text-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400 dark:hover:border-stone-600 dark:hover:text-stone-100'
          }`}
        >
          <SoundIcon muted={muted} />
          <span className="hidden sm:inline">{muted ? 'Unmute' : 'Mute'}</span>
        </button>
      </div>

      <div className="hidden items-center gap-4 border-t border-stone-200 pt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-stone-500 dark:border-stone-800 dark:text-stone-400 md:flex">
        <span className="flex items-center gap-1.5">
          <Key>Space</Key> play / pause
        </span>
        <span className="flex items-center gap-1.5">
          <Key>←</Key> step back
        </span>
        <span className="flex items-center gap-1.5">
          <Key>→</Key> step forward
        </span>
      </div>
    </div>
  )
}
