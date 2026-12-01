import { describe, it, expect } from 'vitest'
import { formatDimensions, getFilename } from './inspector'

describe('formatDimensions', () => {
  it('formats correctly', () => {
    expect(formatDimensions(1920, 1080)).toBe('1920×1080')
  })
  it('returns unknown when both zero', () => {
    expect(formatDimensions(0, 0)).toBe('unknown')
  })
})

describe('getFilename', () => {
  it('extracts filename from URL', () => {
    expect(getFilename('https://cdn.example.com/images/hero.jpg')).toBe('hero.jpg')
  })
  it('strips query string', () => {
    expect(getFilename('https://cdn.example.com/img.png?v=2')).toBe('img.png')
  })
  it('handles data URI', () => {
    const result = getFilename('data:image/png;base64,abc')
    expect(typeof result).toBe('string')
  })
})
