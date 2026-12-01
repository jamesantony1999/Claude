import { describe, it, expect } from 'vitest'
import { normalizeDomain } from './blocking'

describe('normalizeDomain', () => {
  it('strips protocol', () => {
    expect(normalizeDomain('https://twitter.com')).toBe('twitter.com')
  })
  it('strips path', () => {
    expect(normalizeDomain('twitter.com/home')).toBe('twitter.com')
  })
  it('strips www.', () => {
    expect(normalizeDomain('www.twitter.com')).toBe('twitter.com')
  })
  it('strips port', () => {
    expect(normalizeDomain('localhost:3000')).toBe('localhost')
  })
  it('lowercases', () => {
    expect(normalizeDomain('Twitter.COM')).toBe('twitter.com')
  })
  it('handles combined cases', () => {
    expect(normalizeDomain('  https://www.Reddit.com/r/all  ')).toBe('reddit.com')
  })
})
