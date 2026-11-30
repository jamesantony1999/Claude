import { describe, it, expect } from 'vitest'
import { formatBytes, truncate, escapeHtml, clamp, roundTo } from './format'

describe('format utilities', () => {
  it('formats bytes correctly', () => {
    expect(formatBytes(0)).toBe('0 Bytes')
    expect(formatBytes(1024)).toBe('1 KB')
    expect(formatBytes(1048576)).toBe('1 MB')
  })

  it('truncates strings', () => {
    expect(truncate('hello world', 5)).toBe('he...')
    expect(truncate('hi', 10)).toBe('hi')
  })

  it('escapes HTML', () => {
    expect(escapeHtml('<b>test</b>')).toBe('&lt;b&gt;test&lt;/b&gt;')
    expect(escapeHtml('a & b')).toBe('a &amp; b')
  })

  it('clamps values', () => {
    expect(clamp(5, 1, 10)).toBe(5)
    expect(clamp(-5, 0, 10)).toBe(0)
    expect(clamp(15, 0, 10)).toBe(10)
  })

  it('rounds to decimal places', () => {
    expect(roundTo(3.14159, 2)).toBe(3.14)
    expect(roundTo(3.14159, 3)).toBe(3.142)
    expect(roundTo(100, 2)).toBe(100)
  })
})
