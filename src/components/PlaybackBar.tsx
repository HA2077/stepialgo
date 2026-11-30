import { useState } from 'react'
import type { ReactNode } from 'react'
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

function IconButton({
  label,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
      }`}
    >
      {children}
    </button>
  )
}

function StepBackIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M18 6 8 12l10 6V6Z" />
      <path d="M5 5v14" />
    </svg>
  )
}

function StepForwardIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="m6 6 10 6-10 6V6Z" />
      <path d="M19 5v14" />
    </svg>
  )
}

function PlayIcon({ playing }: { playing: boolean }) {
  return playing ? (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.87l10-6.5a1 1 0 0 0 0-1.74l-10-6.5A1 1 0 0 0 8 5.5Z" />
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
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M4 4v6h6" />
      <path d="M4.6 15a8 8 0 1 0 .9-6.4L4 10" />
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
      className="h-4 w-4"
    >
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      {muted ? (
        <path d="m16 9 5 6M21 9l-5 6" />
      ) : (
        <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8 8 0 0 1 0 12" />
      )}
    </svg>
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
  const [muted, setMutedState] = useState(isMuted)
  const lastIndex = Math.max(0, totalSteps - 1)
  const hasSteps = totalSteps > 0

  function toggleMute() {
    const next = !muted
    setMuted(next)
    setMutedState(next)
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex items-center gap-1">
        <IconButton label="Reset" onClick={onReset}>
          <ResetIcon />
        </IconButton>
        <IconButton
          label="Step back"
          onClick={onStepBack}
          disabled={!hasSteps || currentIndex <= 0}
        >
          <StepBackIcon />
        </IconButton>
        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          aria-pressed={isPlaying}
          onClick={onPlayPause}
          disabled={!hasSteps}
          className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm shadow-blue-600/30 transition-all duration-200 hover:scale-105 hover:bg-blue-700 hover:shadow-md hover:shadow-blue-600/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 disabled:hover:shadow-sm dark:bg-blue-500 dark:hover:bg-blue-400 dark:focus-visible:ring-offset-slate-950"
        >
          {isPlaying ? (
            <span className="absolute inset-0 rounded-full bg-blue-500/40 motion-safe:animate-ping dark:bg-blue-400/30" />
          ) : null}
          <span className="relative">
            <PlayIcon playing={isPlaying} />
          </span>
        </button>
        <IconButton
          label="Step forward"
          onClick={onStepForward}
          disabled={!hasSteps || currentIndex >= lastIndex}
        >
          <StepForwardIcon />
        </IconButton>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="w-16 shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-center font-mono text-[11px] tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {currentIndex} / {lastIndex}
        </span>
        <input
          type="range"
          aria-label="Timeline"
          min={0}
          max={lastIndex}
          step={1}
          value={Math.min(currentIndex, lastIndex)}
          onChange={(event) => onSeek(Number(event.target.value))}
          disabled={!hasSteps}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-600 transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-700 dark:accent-blue-400"
        />
      </div>

      <div
        role="group"
        aria-label="Speed presets"
        className="hidden items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 sm:flex dark:bg-slate-800"
      >
        {SPEEDS.map((speed) => {
          const active = speedMultiplier === speed
          return (
            <button
              key={speed}
              type="button"
              aria-pressed={active}
              aria-label={`Speed ${speed} times`}
              onClick={() => onSpeedChange(speed)}
              className={`rounded-md px-1.5 py-1 font-mono text-[11px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                active
                  ? 'bg-white font-semibold text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {speed}×
            </button>
          )
        })}
      </div>

      <label className="flex items-center gap-2 text-xs text-slate-500 sm:hidden dark:text-slate-400">
        <span className="sr-only">Playback speed</span>
        <select
          aria-label="Playback speed"
          value={String(speedMultiplier)}
          onChange={(event) => onSpeedChange(Number(event.target.value))}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-xs tabular-nums text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {SPEEDS.map((speed) => (
            <option key={speed} value={speed}>
              {speed}×
            </option>
          ))}
        </select>
      </label>

      <IconButton
        label={muted ? 'Unmute sound' : 'Mute sound'}
        onClick={toggleMute}
        active={muted}
      >
        <SoundIcon muted={muted} />
      </IconButton>
    </div>
  )
}
