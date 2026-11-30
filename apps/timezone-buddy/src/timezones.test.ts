import { describe, it, expect } from 'vitest'
import { validateTimezone, getOffsetLabel, isWorkingHour, getTimeInZone, getDaysDifference, POPULAR_CITIES } from './timezones'

describe('validateTimezone', () => {
  it('accepts valid IANA timezone', () => {
    expect(validateTimezone('America/New_York')).toBe(true)
    expect(validateTimezone('Asia/Tokyo')).toBe(true)
    expect(validateTimezone('Europe/London')).toBe(true)
  })
  it('rejects invalid timezone', () => {
    expect(validateTimezone('Invalid/Zone')).toBe(false)
    expect(validateTimezone('UTC+5')).toBe(false)
  })
})

describe('getOffsetLabel', () => {
  it('returns a string starting with UTC', () => {
    const label = getOffsetLabel('America/New_York')
    expect(typeof label).toBe('string')
    expect(label.startsWith('UTC')).toBe(true)
  })
})

describe('getTimeInZone', () => {
  it('returns a formatted time string', () => {
    const t = getTimeInZone('Asia/Tokyo', true)
    expect(typeof t).toBe('string')
    expect(t.length).toBeGreaterThan(4)
  })
})

describe('isWorkingHour', () => {
  it('returns a boolean', () => {
    expect(typeof isWorkingHour('America/New_York')).toBe('boolean')
  })
  it('detects working hour (9am fixture)', () => {
    // Create a date at 10:00 AM New York
    const d = new Date('2024-06-15T14:00:00Z') // 10am EDT (UTC-4)
    expect(isWorkingHour('America/New_York', d)).toBe(true)
  })
  it('detects non-working hour (midnight fixture)', () => {
    const d = new Date('2024-06-15T04:00:00Z') // midnight EDT
    expect(isWorkingHour('America/New_York', d)).toBe(false)
  })
})

describe('getDaysDifference', () => {
  it('returns correct day count', () => {
    const d1 = new Date('2024-01-01')
    const d2 = new Date('2024-01-08')
    expect(getDaysDifference(d1, d2)).toBe(7)
  })
  it('is order-independent', () => {
    const d1 = new Date('2024-03-10')
    const d2 = new Date('2024-03-05')
    expect(getDaysDifference(d1, d2)).toBe(5)
  })
})

describe('POPULAR_CITIES', () => {
  it('has at least 20 cities', () => {
    expect(POPULAR_CITIES.length).toBeGreaterThanOrEqual(20)
  })
  it('all timezones are valid', () => {
    for (const c of POPULAR_CITIES) {
      expect(validateTimezone(c.timezone), `${c.city}: ${c.timezone}`).toBe(true)
    }
  })
})
