import { describe, it, expect } from 'vitest'
import { searchHistory, measurementToCSS, measurementSummary } from './history'
import type { Measurement } from './history'

const elementMeasurement: Measurement = {
  id: '1', timestamp: Date.now(), url: 'https://example.com', mode: 'element',
  tagName: 'div', selector: '#hero > div.card', rect: { width: 320, height: 180 },
  margin: [8, 8, 8, 8], padding: [16, 16, 16, 16], color: 'rgb(0, 0, 0)', backgroundColor: 'rgb(255, 255, 255)',
}

const distanceMeasurement: Measurement = {
  id: '2', timestamp: Date.now(), url: 'https://example.com', mode: 'distance',
  distance: { dx: 100, dy: 50, dist: 112 },
}

describe('searchHistory', () => {
  it('filters by selector', () => {
    expect(searchHistory('hero', [elementMeasurement, distanceMeasurement]).length).toBe(1)
  })
  it('returns all with empty query', () => {
    expect(searchHistory('', [elementMeasurement, distanceMeasurement]).length).toBe(2)
  })
})

describe('measurementToCSS', () => {
  it('includes dimensions and spacing', () => {
    const css = measurementToCSS(elementMeasurement)
    expect(css).toContain('width: 320px;')
    expect(css).toContain('margin: 8px 8px 8px 8px;')
  })
})

describe('measurementSummary', () => {
  it('summarizes element measurement', () => {
    expect(measurementSummary(elementMeasurement)).toBe('320×180px')
  })
  it('summarizes distance measurement', () => {
    expect(measurementSummary(distanceMeasurement)).toBe('Δx:100 Δy:50 dist:112px')
  })
})
