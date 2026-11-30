import { useEffect, useRef, useState } from 'react'

export function useCountUp(value: number, durationMs = 280): number {
  const previous = useRef(value)
  const [shown, setShown] = useState(value)

  useEffect(() => {
    const from = previous.current
    previous.current = value
    if (from === value) return

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduceMotion || typeof requestAnimationFrame === 'undefined') {
      requestAnimationFrame(() => setShown(value))
      return
    }

    let frame = 0
    const startedAt = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / durationMs)
      const eased = 1 - (1 - progress) ** 3
      setShown(progress >= 1 ? value : Math.round(from + (value - from) * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [durationMs, value])

  return shown
}
