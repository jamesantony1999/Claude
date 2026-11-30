import { describe, it, expect } from 'vitest'
import { formatTime, getBreakDuration, getRemainingSeconds, DEFAULT_SETTINGS } from './timer'

describe('formatTime', () => {
  it('formats 0 seconds', () => expect(formatTime(0)).toBe('00:00'))
  it('formats 25 minutes', () => expect(formatTime(25 * 60)).toBe('25:00'))
  it('formats 5 minutes 30 seconds', () => expect(formatTime(330)).toBe('05:30'))
  it('handles negative as zero', () => expect(formatTime(-5)).toBe('00:00'))
})

describe('getBreakDuration', () => {
  it('returns short break normally', () => {
    expect(getBreakDuration(1, DEFAULT_SETTINGS)).toBe(5)
    expect(getBreakDuration(3, DEFAULT_SETTINGS)).toBe(5)
  })
  it('returns long break every 4 sessions', () => {
    expect(getBreakDuration(4, DEFAULT_SETTINGS)).toBe(15)
    expect(getBreakDuration(8, DEFAULT_SETTINGS)).toBe(15)
  })
})

describe('getRemainingSeconds', () => {
  it('returns 0 for null', () => expect(getRemainingSeconds(null)).toBe(0))
  it('returns 0 for past time', () => expect(getRemainingSeconds(Date.now() - 1000)).toBe(0))
  it('returns positive for future time', () => {
    const future = Date.now() + 60000
    const remaining = getRemainingSeconds(future)
    expect(remaining).toBeGreaterThan(55)
    expect(remaining).toBeLessThanOrEqual(60)
  })
})
