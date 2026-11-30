import { describe, expect, it } from 'vitest'
import { formatCount } from '../core/counterStats'

describe('formatCount', () => {
  it('leaves small values alone', () => {
    expect(formatCount(0)).toBe('0')
    expect(formatCount(42)).toBe('42')
    expect(formatCount(999)).toBe('999')
  })

  it('shortens thousands and millions', () => {
    expect(formatCount(1_000)).toBe('1k')
    expect(formatCount(12_345)).toBe('12.3k')
    expect(formatCount(2_000_000)).toBe('2M')
    expect(formatCount(3_450_000)).toBe('3.5M')
  })

  it('never prints a negative or non-finite value', () => {
    expect(formatCount(-5)).toBe('0')
    expect(formatCount(Number.NaN)).toBe('0')
    expect(formatCount(Number.POSITIVE_INFINITY)).toBe('0')
  })
})
