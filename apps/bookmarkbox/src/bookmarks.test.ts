import { describe, it, expect } from 'vitest'
import { createBookmark, isDuplicate, searchBookmarks, exportToJSON, importFromJSON, exportToHTML } from './bookmarks'
import type { Bookmark, Collection } from './types'

const bm1 = createBookmark('https://example.com', 'Example')
const bm2 = createBookmark('https://github.com', 'GitHub', 'Dev')

describe('createBookmark', () => {
  it('creates bookmark with correct fields', () => {
    expect(bm1.url).toBe('https://example.com')
    expect(bm1.title).toBe('Example')
    expect(typeof bm1.id).toBe('string')
    expect(bm1.id.length).toBeGreaterThan(0)
    expect(bm1.favorite).toBe(false)
  })
})

describe('isDuplicate', () => {
  it('detects exact URL duplicate', () => {
    expect(isDuplicate('https://example.com', [bm1])).toBe(true)
  })
  it('returns false for unique URL', () => {
    expect(isDuplicate('https://newsite.com', [bm1])).toBe(false)
  })
  it('normalizes URLs', () => {
    expect(isDuplicate('https://example.com/', [bm1])).toBe(true)
  })
})

describe('searchBookmarks', () => {
  const bookmarks = [bm1, bm2]
  it('finds by title', () => {
    expect(searchBookmarks('example', bookmarks).length).toBe(1)
  })
  it('filters by collection', () => {
    expect(searchBookmarks('', bookmarks, { collection: 'Dev' }).length).toBe(1)
  })
  it('returns all with empty query', () => {
    expect(searchBookmarks('', bookmarks).length).toBe(2)
  })
})

describe('exportToJSON / importFromJSON', () => {
  it('round-trips correctly', () => {
    const json = exportToJSON([bm1, bm2], [])
    const result = importFromJSON(json)
    expect(result).not.toBeNull()
    expect(result!.bookmarks.length).toBe(2)
    expect(result!.bookmarks[0].url).toBe(bm1.url)
  })
  it('returns null for invalid JSON', () => {
    expect(importFromJSON('not json')).toBeNull()
  })
  it('returns null for missing bookmarks array', () => {
    expect(importFromJSON('{"version":1}')).toBeNull()
  })
})

describe('exportToHTML', () => {
  it('produces valid NETSCAPE format', () => {
    const html = exportToHTML([bm1])
    expect(html).toContain('NETSCAPE-Bookmark-file-1')
    expect(html).toContain(bm1.url)
    expect(html).toContain(bm1.title)
  })
})
