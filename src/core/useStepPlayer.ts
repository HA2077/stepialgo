import { useCallback, useEffect, useRef, useState } from 'react'
import type { Step } from './types'

export const BASE_STEP_INTERVAL_MS = 500

const MIN_SPEED = 0.25
const MAX_SPEED = 4

function clampIndex(index: number, length: number) {
  const lastIndex = Math.max(0, length - 1)
  if (Number.isNaN(index)) return 0
  return Math.min(Math.max(0, Math.trunc(index)), lastIndex)
}

export function useStepPlayer<State>(
  steps: Step<State>[],
  onStepChange?: (step: Step<State>) => void,
) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speedMultiplier, setSpeedMultiplier] = useState(1)
  const [trackedSteps, setTrackedSteps] = useState(steps)
  const currentIndexRef = useRef(currentIndex)

  if (trackedSteps !== steps) {
    setTrackedSteps(steps)
    setCurrentIndex(0)
    setIsPlaying(false)
  }

  const lastIndex = Math.max(0, steps.length - 1)

  useEffect(() => {
    currentIndexRef.current = currentIndex
  }, [currentIndex])

  const onStepChangeRef = useRef(onStepChange)
  useEffect(() => {
    onStepChangeRef.current = onStepChange
  }, [onStepChange])

  useEffect(() => {
    const step = steps[currentIndex]
    if (step) onStepChangeRef.current?.(step)
  }, [currentIndex, steps])

  const goTo = useCallback(
    (index: number) => {
      const next = clampIndex(index, steps.length)
      currentIndexRef.current = next
      setCurrentIndex(next)
      if (next >= lastIndex) setIsPlaying(false)
    },
    [lastIndex, steps.length],
  )

  useEffect(() => {
    if (!isPlaying) return
    const interval = setInterval(() => {
      goTo(currentIndexRef.current + 1)
    }, BASE_STEP_INTERVAL_MS / speedMultiplier)
    return () => clearInterval(interval)
  }, [goTo, isPlaying, speedMultiplier])

  const play = useCallback(() => {
    if (lastIndex === 0) return
    if (currentIndexRef.current >= lastIndex) {
      currentIndexRef.current = 0
      setCurrentIndex(0)
    }
    setIsPlaying(true)
  }, [lastIndex])

  const pause = useCallback(() => setIsPlaying(false), [])

  const togglePlay = useCallback(() => {
    if (isPlaying) pause()
    else play()
  }, [isPlaying, pause, play])

  const stepForward = useCallback(() => {
    goTo(currentIndexRef.current + 1)
  }, [goTo])

  const stepBackward = useCallback(() => {
    goTo(currentIndexRef.current - 1)
  }, [goTo])

  const seekTo = useCallback((index: number) => goTo(index), [goTo])

  const reset = useCallback(() => {
    currentIndexRef.current = 0
    setCurrentIndex(0)
    setIsPlaying(false)
  }, [])

  const setSpeed = useCallback((mult: number) => {
    if (!Number.isFinite(mult)) return
    setSpeedMultiplier(Math.min(MAX_SPEED, Math.max(MIN_SPEED, mult)))
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      const isFormField =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (isFormField) return

      const isClickTarget =
        target instanceof HTMLElement &&
        (target.tagName === 'BUTTON' || target.tagName === 'A')

      if (event.code === 'Space') {
        if (isClickTarget) return
        event.preventDefault()
        togglePlay()
      } else if (event.code === 'ArrowRight') {
        event.preventDefault()
        stepForward()
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault()
        stepBackward()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [togglePlay, stepForward, stepBackward])

  return {
    currentIndex,
    isPlaying,
    speedMultiplier,
    play,
    pause,
    togglePlay,
    stepForward,
    stepBackward,
    seekTo,
    reset,
    setSpeed,
  }
}
