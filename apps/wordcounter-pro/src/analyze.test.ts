import { describe, it, expect } from 'vitest'
import { analyzeText, getKeywords, formatReadingTime } from './analyze'

describe('analyzeText', () => {
  it('returns zeros for empty string', () => {
    const r = analyzeText('')
    expect(r.wordCount).toBe(0)
    expect(r.charCount).toBe(0)
    expect(r.sentenceCount).toBe(0)
  })

  it('counts words correctly', () => {
    const r = analyzeText('Hello world foo bar')
    expect(r.wordCount).toBe(4)
  })

  it('counts chars with and without spaces', () => {
    const r = analyzeText('hi there')
    expect(r.charCount).toBe(8)
    expect(r.charCountNoSpaces).toBe(7)
  })

  it('counts sentences', () => {
    const r = analyzeText('Hello world. How are you? I am fine!')
    expect(r.sentenceCount).toBe(3)
  })

  it('counts paragraphs', () => {
    const r = analyzeText('Para one.\n\nPara two.\n\nPara three.')
    expect(r.paragraphCount).toBe(3)
  })

  it('counts lines', () => {
    const r = analyzeText('line1\nline2\nline3')
    expect(r.lineCount).toBe(3)
  })

  it('handles emoji in character count (Unicode-safe)', () => {
    // 👋 is a single code point but > 1 UTF-16 code unit
    const r = analyzeText('👋 hello')
    expect(r.charCount).toBe(7) // ['👋', ' ', 'h', 'e', 'l', 'l', 'o']
  })

  it('handles whitespace-only string', () => {
    const r = analyzeText('   \n  ')
    expect(r.wordCount).toBe(0)
  })

  it('calculates avgWordLength', () => {
    // "cat" (3) + "fish" (4) = 7 / 2 = 3.5
    const r = analyzeText('cat fish')
    expect(r.avgWordLength).toBe(3.5)
  })
})

describe('getKeywords', () => {
  it('returns top keywords by frequency', () => {
    const text = 'apple orange apple banana apple orange'
    const kw = getKeywords(text, 3, 5)
    expect(kw[0].word).toBe('apple')
    expect(kw[0].count).toBe(3)
  })

  it('filters stop words', () => {
    const text = 'the the the quick brown fox'
    const kw = getKeywords(text, 3, 10)
    expect(kw.find((k) => k.word === 'the')).toBeUndefined()
  })

  it('returns empty array for empty input', () => {
    expect(getKeywords('', 3, 10)).toEqual([])
  })
})

describe('formatReadingTime', () => {
  it('formats sub-minute', () => {
    expect(formatReadingTime(0.5)).toBe('30s read')
  })
  it('formats whole minutes', () => {
    expect(formatReadingTime(2)).toBe('2m')
  })
  it('formats minutes and seconds', () => {
    expect(formatReadingTime(1.5)).toBe('1m 30s')
  })
})
