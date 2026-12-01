import { describe, it, expect } from 'vitest'
import { extractMetadata, type PageMetadata } from './metadata'

function mockDOM(html: string) {
  document.documentElement.innerHTML = html
}

describe('extractMetadata', () => {
  it('extracts title', () => {
    mockDOM('<head><title>Test Page</title></head><body></body>')
    const m = extractMetadata()
    expect(m.title).toBe('Test Page')
  })

  it('extracts meta description', () => {
    mockDOM('<head><meta name="description" content="A test description"></head><body></body>')
    const m = extractMetadata()
    expect(m.description).toBe('A test description')
  })

  it('extracts og tags', () => {
    mockDOM('<head><meta property="og:title" content="OG Title"><meta property="og:image" content="https://img.example.com/x.jpg"></head><body></body>')
    const m = extractMetadata()
    expect(m.ogTitle).toBe('OG Title')
    expect(m.ogImage).toBe('https://img.example.com/x.jpg')
  })

  it('reports missing title issue', () => {
    mockDOM('<head></head><body></body>')
    const m = extractMetadata()
    expect(m.issues.some((i) => i.includes('title'))).toBe(true)
  })

  it('reports long title issue', () => {
    mockDOM(`<head><title>${'A'.repeat(70)}</title></head><body></body>`)
    const m = extractMetadata()
    expect(m.issues.some((i) => i.includes('Title too long'))).toBe(true)
  })

  it('reports missing description issue', () => {
    mockDOM('<head><title>OK Title Here</title></head><body></body>')
    const m = extractMetadata()
    expect(m.issues.some((i) => i.includes('description'))).toBe(true)
  })

  it('counts headings', () => {
    mockDOM('<head><title>T</title></head><body><h1>Main</h1><h2>Sub</h2></body>')
    const m = extractMetadata()
    expect(m.headings.length).toBe(2)
    expect(m.headings[0].level).toBe(1)
  })

  it('flags multiple H1s', () => {
    mockDOM('<head><title>T</title></head><body><h1>A</h1><h1>B</h1></body>')
    const m = extractMetadata()
    expect(m.issues.some((i) => i.includes('Multiple H1'))).toBe(true)
  })

  it('reports no H1', () => {
    mockDOM('<head><title>T</title></head><body><h2>Sub</h2></body>')
    const m = extractMetadata()
    expect(m.issues.some((i) => i.includes('No H1'))).toBe(true)
  })

  it('extracts lang', () => {
    document.documentElement.setAttribute('lang', 'en')
    const m = extractMetadata()
    expect(m.lang).toBe('en')
  })
})
