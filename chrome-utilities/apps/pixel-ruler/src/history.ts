export interface Measurement {
  id: string
  timestamp: number
  url: string
  mode: 'element' | 'distance'
  tagName?: string
  selector?: string
  xpath?: string
  rect?: { width: number; height: number }
  margin?: [number, number, number, number]
  padding?: [number, number, number, number]
  color?: string
  backgroundColor?: string
  fontFamily?: string
  fontSize?: string
  distance?: { dx: number; dy: number; dist: number }
}

const HISTORY_KEY = 'pxr-history'
const MAX_HISTORY = 50

export async function getHistory(): Promise<Measurement[]> {
  if (typeof chrome === 'undefined' || !chrome.storage) return []
  const r = await chrome.storage.local.get(HISTORY_KEY)
  return (r[HISTORY_KEY] as Measurement[]) ?? []
}

export async function saveHistory(items: Measurement[]): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [HISTORY_KEY]: items.slice(0, MAX_HISTORY) })
}

export function searchHistory(query: string, items: Measurement[]): Measurement[] {
  if (!query.trim()) return items
  const q = query.toLowerCase()
  return items.filter(
    (m) =>
      (m.selector ?? '').toLowerCase().includes(q) ||
      (m.tagName ?? '').toLowerCase().includes(q) ||
      m.url.toLowerCase().includes(q)
  )
}

export function measurementToCSS(m: Measurement): string {
  const lines: string[] = []
  if (m.rect) lines.push(`width: ${m.rect.width}px;`, `height: ${m.rect.height}px;`)
  if (m.margin) lines.push(`margin: ${m.margin[0]}px ${m.margin[1]}px ${m.margin[2]}px ${m.margin[3]}px;`)
  if (m.padding) lines.push(`padding: ${m.padding[0]}px ${m.padding[1]}px ${m.padding[2]}px ${m.padding[3]}px;`)
  if (m.color) lines.push(`color: ${m.color};`)
  if (m.backgroundColor) lines.push(`background-color: ${m.backgroundColor};`)
  if (m.fontFamily) lines.push(`font-family: ${m.fontFamily};`)
  if (m.fontSize) lines.push(`font-size: ${m.fontSize};`)
  return lines.join('\n')
}

export function measurementSummary(m: Measurement): string {
  if (m.mode === 'distance' && m.distance) {
    return `Δx:${m.distance.dx} Δy:${m.distance.dy} dist:${m.distance.dist}px`
  }
  if (m.rect) return `${m.rect.width}×${m.rect.height}px`
  return ''
}
