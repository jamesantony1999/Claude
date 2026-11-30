import { describe, it, expect } from 'vitest'
import { convert } from './conversions'

describe('conversions', () => {
  it('converts meters to feet', () => {
    expect(convert(1, 'm', 'ft', 'length')).toBeCloseTo(3.28084, 4)
  })
  it('converts km to miles', () => {
    expect(convert(1, 'km', 'mi', 'length')).toBeCloseTo(0.621371, 4)
  })
  it('converts Celsius to Fahrenheit', () => {
    expect(convert(100, 'c', 'f', 'temperature')).toBeCloseTo(212, 4)
    expect(convert(0, 'c', 'f', 'temperature')).toBeCloseTo(32, 4)
  })
  it('converts kg to pounds', () => {
    expect(convert(1, 'kg', 'lb', 'weight')).toBeCloseTo(2.20462, 4)
  })
  it('converts GB to GiB', () => {
    expect(convert(1, 'gb', 'gib', 'digital')).toBeCloseTo(0.93132, 4)
  })
  it('converts speed mph to kph', () => {
    expect(convert(60, 'mph', 'kph', 'speed')).toBeCloseTo(96.5606, 3)
  })
  it('returns NaN for invalid units', () => {
    expect(convert(1, 'invalid', 'm', 'length')).toBeNaN()
  })
})
