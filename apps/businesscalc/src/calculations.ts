export interface GSTResult { taxable: number; gst: number; total: number }
export interface ProfitResult { profit: number; margin: number; markup: number }
export interface DiscountResult { discounted: number; savings: number }
export interface MarkupResult { sellingPrice: number; profit: number }

function r2(n: number): number {
  return Math.round(n * 100) / 100
}

export function calcGST(amount: number, rate: number, inclusive: boolean): GSTResult {
  if (inclusive) {
    const taxable = r2(amount / (1 + rate / 100))
    const gst = r2(amount - taxable)
    return { taxable, gst, total: amount }
  } else {
    const gst = r2(amount * rate / 100)
    return { taxable: amount, gst, total: r2(amount + gst) }
  }
}

export function calcProfit(revenue: number, cost: number): ProfitResult {
  const profit = r2(revenue - cost)
  const margin = revenue === 0 ? NaN : r2(profit / revenue * 100)
  const markup = cost === 0 ? NaN : r2(profit / cost * 100)
  return { profit, margin, markup }
}

export function calcROI(gain: number, cost: number): number {
  if (cost === 0) return NaN
  return r2((gain - cost) / cost * 100)
}

export function calcROAS(revenue: number, adSpend: number): number {
  if (adSpend === 0) return NaN
  return r2(revenue / adSpend)
}

export function calcBreakEven(fixedCosts: number, pricePerUnit: number, variableCostPerUnit: number): number {
  const contribution = pricePerUnit - variableCostPerUnit
  if (contribution === 0) return NaN
  return Math.ceil(fixedCosts / contribution)
}

export function calcDiscount(original: number, discountPercent: number): DiscountResult {
  const savings = r2(original * discountPercent / 100)
  return { discounted: r2(original - savings), savings }
}

export function calcPercentage(value: number, total: number): number {
  if (total === 0) return NaN
  return r2(value / total * 100)
}

export function calcMarkup(cost: number, markupPercent: number): MarkupResult {
  const profit = r2(cost * markupPercent / 100)
  return { sellingPrice: r2(cost + profit), profit }
}

export function calcCommission(revenue: number, rate: number): number {
  return r2(revenue * rate / 100)
}

export function calcRevenue(units: number, pricePerUnit: number): number {
  return r2(units * pricePerUnit)
}

export function calcExpense(items: { amount: number; label: string }[]): number {
  return r2(items.reduce((sum, i) => sum + i.amount, 0))
}

export const GST_RATES = [0, 5, 12, 18, 28]
