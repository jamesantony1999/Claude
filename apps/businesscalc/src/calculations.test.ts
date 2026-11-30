import { describe, it, expect } from 'vitest'
import { calcGST, calcProfit, calcROI, calcROAS, calcBreakEven, calcDiscount, calcMarkup, calcCommission, calcPercentage } from './calculations'

describe('calcGST', () => {
  it('inclusive: extracts GST from total', () => {
    const r = calcGST(1180, 18, true)
    expect(r.taxable).toBeCloseTo(1000, 1)
    expect(r.gst).toBeCloseTo(180, 1)
    expect(r.total).toBe(1180)
  })
  it('exclusive: adds GST to base', () => {
    const r = calcGST(1000, 18, false)
    expect(r.taxable).toBe(1000)
    expect(r.gst).toBe(180)
    expect(r.total).toBe(1180)
  })
  it('zero rate returns no tax', () => {
    const r = calcGST(500, 0, false)
    expect(r.gst).toBe(0)
    expect(r.total).toBe(500)
  })
})

describe('calcProfit', () => {
  it('calculates profit, margin and markup', () => {
    const r = calcProfit(1000, 600)
    expect(r.profit).toBe(400)
    expect(r.margin).toBeCloseTo(40, 1)
    expect(r.markup).toBeCloseTo(66.67, 1)
  })
  it('returns NaN for zero revenue margin', () => {
    const r = calcProfit(0, 100)
    expect(isNaN(r.margin)).toBe(true)
  })
  it('returns NaN for zero cost markup', () => {
    const r = calcProfit(100, 0)
    expect(isNaN(r.markup)).toBe(true)
  })
})

describe('calcROI', () => {
  it('calculates correctly', () => {
    expect(calcROI(1500, 1000)).toBe(50)
    expect(calcROI(800, 1000)).toBe(-20)
  })
  it('returns NaN for zero cost', () => {
    expect(isNaN(calcROI(100, 0))).toBe(true)
  })
})

describe('calcROAS', () => {
  it('calculates correctly', () => {
    expect(calcROAS(5000, 1000)).toBe(5)
  })
  it('returns NaN for zero spend', () => {
    expect(isNaN(calcROAS(100, 0))).toBe(true)
  })
})

describe('calcBreakEven', () => {
  it('calculates break-even units', () => {
    expect(calcBreakEven(10000, 50, 30)).toBe(500)
  })
  it('returns NaN when no contribution margin', () => {
    expect(isNaN(calcBreakEven(1000, 20, 20))).toBe(true)
  })
})

describe('calcDiscount', () => {
  it('applies discount', () => {
    const r = calcDiscount(200, 25)
    expect(r.discounted).toBe(150)
    expect(r.savings).toBe(50)
  })
})

describe('calcMarkup', () => {
  it('applies markup', () => {
    const r = calcMarkup(100, 50)
    expect(r.sellingPrice).toBe(150)
    expect(r.profit).toBe(50)
  })
})

describe('calcCommission', () => {
  it('calculates commission', () => {
    expect(calcCommission(10000, 5)).toBe(500)
  })
})

describe('calcPercentage', () => {
  it('calculates percentage', () => {
    expect(calcPercentage(30, 120)).toBeCloseTo(25, 1)
  })
  it('returns NaN for zero total', () => {
    expect(isNaN(calcPercentage(5, 0))).toBe(true)
  })
})
