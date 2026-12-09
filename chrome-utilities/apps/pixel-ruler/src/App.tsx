import React, { useState, useEffect, useMemo } from 'react'
import { copyToClipboard } from '@chrome-utils/utilities'
import { getHistory, saveHistory, searchHistory, measurementToCSS, measurementSummary } from './history'
import type { Measurement } from './history'


type ToastType = 'success' | 'error' | 'info'
function useToast() {
  const [toast, setToast] = React.useState<{ msg: string; type: ToastType } | null>(null)
  React.useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(t)
  }, [toast])
  const toastBg = { success: '#10B981', error: '#EF4444', info: '#3B82F6' }
  const ToastEl = toast ? (
    <div style={{ position: 'fixed', bottom: 12, left: '50%', transform: 'translateX(-50%)', background: toastBg[toast.type], color: '#fff', padding: '6px 14px', borderRadius: 8, fontSize: 12, zIndex: 9999, whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,0.18)' }}>
      {toast.msg}
    </div>
  ) : null
  return { show: (msg: string, type: ToastType = 'info') => setToast({ msg, type }), ToastEl }
}
export default function App() {
  const { show, ToastEl } = useToast()
  const [active, setActive] = useState(false)
  const [mode, setMode] = useState<'element' | 'distance'>('element')
  const [tab, setTab] = useState<'measure' | 'history'>('measure')
  const [history, setHistoryState] = useState<Measurement[]>([])
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    getHistory().then(setHistoryState)
  }, [])

  const filteredHistory = useMemo(() => searchHistory(search, history), [search, history])

  async function toggleRuler() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
      show('Extension APIs unavailable', 'error')
      return
    }
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!activeTab?.id) { show('No active tab', 'error'); return }

      if (active) {
        await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: stopRuler,
        })
        setActive(false)
      } else {
        await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: startRuler,
          args: [mode],
        })
        setActive(true)
        window.close()
      }
    } catch {
      show('Cannot activate on this page', 'error')
    }
  }

  async function deleteEntry(id: string) {
    const updated = history.filter((m) => m.id !== id)
    setHistoryState(updated)
    await saveHistory(updated)
  }

  async function clearHistory() {
    setHistoryState([])
    await saveHistory([])
    show('History cleared', 'info')
  }

  function copy(label: string, value: string) {
    copyToClipboard(value).then((ok) => show(ok ? `${label} copied!` : 'Copy failed', ok ? 'success' : 'error'))
  }

  return (
    <div className="flex flex-col bg-[#ffffff]" style={{ width: 340, minHeight: 320 }}>
      {ToastEl}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#E8ECF4]">
        <div className="h-7 w-7 rounded-lg bg-[#2563EB] flex items-center justify-center text-white text-sm font-bold">P</div>
        <span className="text-sm font-semibold text-[#111827]">PixelRuler</span>
        <div className="ml-auto flex gap-1">
          {(['measure', 'history'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors capitalize ${tab === t ? 'bg-[#2563EB] text-white' : 'text-[#6B7280] hover:bg-[#F1F5F9]'}`}>
              {t === 'history' ? `History (${history.length})` : t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'measure' ? (
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(['element', 'distance'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`p-3 rounded-xl border text-left transition-colors ${mode === m ? 'border-[#2563EB] bg-[#2563EB]/5' : 'border-[#E8ECF4] hover:border-[#2563EB]/50'}`}
              >
                <div className="text-xl mb-1">{m === 'element' ? '⬛' : '↔️'}</div>
                <p className={`text-xs font-medium ${mode === m ? 'text-[#2563EB]' : 'text-[#111827]'}`}>
                  {m === 'element' ? 'Element' : 'Distance'}
                </p>
                <p className="text-xs text-[#6B7280]">
                  {m === 'element' ? 'Hover to measure elements' : 'Click two points to measure'}
                </p>
              </button>
            ))}
          </div>

          <button
            onClick={toggleRuler}
            className={`w-full h-10 text-sm font-medium rounded-xl transition-all ${active
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'bg-[#2563EB] text-white hover:opacity-90'}`}
          >
            {active ? '⬛ Stop Measuring' : '📐 Start Measuring'}
          </button>

          <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E8ECF4] space-y-1.5">
            <p className="text-xs font-medium text-[#6B7280]">How to use</p>
            <ul className="text-xs text-[#6B7280] space-y-1">
              <li>• {mode === 'element' ? 'Hover over any element to see its dimensions, click to save it to History' : 'Click first point, then click second point to save the measurement'}</li>
              <li>• Press <kbd className="px-1 py-0.5 bg-[#F1F5F9] rounded text-xs">Esc</kbd> to stop</li>
              <li>• Measurements are in CSS pixels</li>
            </ul>
          </div>

          <div className="text-xs text-[#9CA3AF] text-center">
            Note: Measurements show CSS pixels, not physical pixels. Device pixel ratio may differ.
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="p-2 border-b border-[#E8ECF4]">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by selector, tag, or page..."
              className="w-full h-7 px-2.5 text-xs bg-[#F8FAFC] border border-[#E8ECF4] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#2563EB] text-[#111827]"
            />
          </div>
          <div className="flex-1 overflow-y-auto p-2" style={{ maxHeight: 360 }}>
            {filteredHistory.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#9CA3AF]">
                {history.length === 0 ? 'No measurements saved yet. Click an element while measuring to save it here.' : 'No matches.'}
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredHistory.map((m) => (
                  <div key={m.id} className="rounded-lg border border-[#E8ECF4] bg-[#F8FAFC]">
                    <button
                      onClick={() => setExpanded(expanded === m.id ? null : m.id)}
                      className="w-full flex items-center justify-between p-2 text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-[#111827] truncate">
                          {m.mode === 'element' ? (m.selector || m.tagName) : 'Distance measurement'}
                        </p>
                        <p className="text-xs text-[#9CA3AF]">{measurementSummary(m)}</p>
                      </div>
                      <span className="text-xs text-[#9CA3AF] shrink-0">{expanded === m.id ? '▲' : '▼'}</span>
                    </button>
                    {expanded === m.id && (
                      <div className="px-2 pb-2 space-y-1.5">
                        <p className="text-xs text-[#9CA3AF] truncate">{m.url}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {m.selector && (
                            <button onClick={() => copy('Selector', m.selector!)} className="text-xs px-2 py-1 bg-[#F1F5F9] rounded hover:text-[#2563EB]">Copy Selector</button>
                          )}
                          {m.xpath && (
                            <button onClick={() => copy('XPath', m.xpath!)} className="text-xs px-2 py-1 bg-[#F1F5F9] rounded hover:text-[#2563EB]">Copy XPath</button>
                          )}
                          {m.rect && (
                            <button onClick={() => copy('Dimensions', `${m.rect!.width}×${m.rect!.height}px`)} className="text-xs px-2 py-1 bg-[#F1F5F9] rounded hover:text-[#2563EB]">Copy Dimensions</button>
                          )}
                          {m.mode === 'element' && (
                            <button onClick={() => copy('CSS', measurementToCSS(m))} className="text-xs px-2 py-1 bg-[#F1F5F9] rounded hover:text-[#2563EB]">Copy CSS</button>
                          )}
                          <button onClick={() => copy('JSON', JSON.stringify(m, null, 2))} className="text-xs px-2 py-1 bg-[#F1F5F9] rounded hover:text-[#2563EB]">Copy JSON</button>
                          <button onClick={() => deleteEntry(m.id)} className="text-xs px-2 py-1 bg-[#F1F5F9] rounded text-red-500 hover:bg-red-50 ml-auto">Delete</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <button onClick={clearHistory} className="w-full h-7 text-xs text-red-500 hover:bg-red-50 rounded-lg">
                  Clear History
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <a
        href="https://buymeacoffee.com/jamesantony"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8, margin: '8px 12px 10px', padding: '10px 0', borderRadius: 10,
          fontSize: 13, fontWeight: 600, color: '#111827', textDecoration: 'none',
          background: '#FFDD00', boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFC800' }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFDD00' }}
      >
        ☕ Buy me a coffee
      </a>
    </div>
  )
}

// Injected into the page via chrome.scripting.executeScript — runs in an
// isolated world, so it must be fully self-contained (no imports/closures
// over module scope besides its own `mode` argument).
function startRuler(mode: string) {
  if ((window as any).__pixelrulerActive) return
  ;(window as any).__pixelrulerActive = true

  const dpr = window.devicePixelRatio || 1

  const overlay = document.createElement('div')
  overlay.id = '__pixelruler-overlay'
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483646;cursor:crosshair;pointer-events:all;'

  const tooltip = document.createElement('div')
  tooltip.id = '__pixelruler-tooltip'
  tooltip.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;background:#1f2937;color:#f9fafb;font-family:monospace;font-size:11px;padding:4px 8px;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,0.3);white-space:nowrap;display:none;'

  const highlight = document.createElement('div')
  highlight.id = '__pixelruler-highlight'
  highlight.style.cssText = 'position:fixed;z-index:2147483645;pointer-events:none;background:rgba(245,158,11,0.15);border:2px solid #F59E0B;display:none;'

  const distLine = document.createElement('canvas')
  distLine.id = '__pixelruler-canvas'
  distLine.style.cssText = 'position:fixed;inset:0;z-index:2147483645;pointer-events:none;display:none;'
  distLine.width = window.innerWidth
  distLine.height = window.innerHeight

  document.body.appendChild(overlay)
  document.body.appendChild(tooltip)
  document.body.appendChild(highlight)
  document.body.appendChild(distLine)

  let firstPoint: { x: number; y: number } | null = null
  let hoveredElement: Element | null = null

  function cssSelector(target: Element): string {
    if (target.id) return '#' + CSS.escape(target.id)
    const path: string[] = []
    let node: Element | null = target
    let depth = 0
    while (node && node.nodeType === 1 && depth < 6) {
      let part = node.tagName.toLowerCase()
      if (node.classList.length > 0) {
        part += '.' + Array.from(node.classList).slice(0, 2).map((c) => CSS.escape(c)).join('.')
      }
      const parent: Element | null = node.parentElement
      if (parent) {
        const siblings = Array.from(parent.children).filter((c) => c.tagName === node!.tagName)
        if (siblings.length > 1) {
          part += `:nth-of-type(${siblings.indexOf(node) + 1})`
        }
      }
      path.unshift(part)
      if (node.id) break
      node = parent
      depth++
    }
    return path.join(' > ')
  }

  function xPath(target: Element): string {
    const parts: string[] = []
    let node: Element | null = target
    while (node && node.nodeType === 1) {
      let index = 1
      let sib = node.previousElementSibling
      while (sib) {
        if (sib.tagName === node.tagName) index++
        sib = sib.previousElementSibling
      }
      parts.unshift(`${node.tagName.toLowerCase()}[${index}]`)
      node = node.parentElement
    }
    return '/' + parts.join('/')
  }

  function flashSavedFeedback(x: number, y: number) {
    const badge = document.createElement('div')
    badge.textContent = '✓ Saved to PixelRuler history'
    badge.style.cssText = `position:fixed;left:${x + 15}px;top:${y + 15}px;z-index:2147483647;background:#10B981;color:#fff;font-family:system-ui,sans-serif;font-size:11px;padding:4px 8px;border-radius:6px;pointer-events:none;transition:opacity 400ms;`
    document.body.appendChild(badge)
    setTimeout(() => { badge.style.opacity = '0' }, 700)
    setTimeout(() => badge.remove(), 1100)
  }

  function showTooltip(x: number, y: number, text: string) {
    tooltip.textContent = text
    tooltip.style.display = 'block'
    const tx = Math.min(x + 15, window.innerWidth - tooltip.offsetWidth - 10)
    const ty = Math.max(y - 35, 10)
    tooltip.style.left = tx + 'px'
    tooltip.style.top = ty + 'px'
  }

  function onMouseMove(e: MouseEvent) {
    if (mode === 'element') {
      overlay.style.pointerEvents = 'none'
      const el = document.elementFromPoint(e.clientX, e.clientY)
      overlay.style.pointerEvents = 'all'
      if (!el || el === overlay || el === tooltip || el === highlight) return
      hoveredElement = el

      const rect = el.getBoundingClientRect()
      const cs = window.getComputedStyle(el)

      highlight.style.display = 'block'
      highlight.style.left = rect.left + 'px'
      highlight.style.top = rect.top + 'px'
      highlight.style.width = rect.width + 'px'
      highlight.style.height = rect.height + 'px'

      showTooltip(
        e.clientX, e.clientY,
        `${Math.round(rect.width)}×${Math.round(rect.height)}px | ` +
        `m:${Math.round(parseFloat(cs.marginTop))} ${Math.round(parseFloat(cs.marginRight))} ${Math.round(parseFloat(cs.marginBottom))} ${Math.round(parseFloat(cs.marginLeft))} | ` +
        `p:${Math.round(parseFloat(cs.paddingTop))} ${Math.round(parseFloat(cs.paddingRight))} ${Math.round(parseFloat(cs.paddingBottom))} ${Math.round(parseFloat(cs.paddingLeft))} | ` +
        `DPR:${dpr} | click to save`
      )
    } else {
      if (firstPoint) {
        const ctx = distLine.getContext('2d')!
        ctx.clearRect(0, 0, distLine.width, distLine.height)
        ctx.strokeStyle = '#F59E0B'
        ctx.lineWidth = 2
        ctx.setLineDash([5, 3])
        ctx.beginPath()
        ctx.moveTo(firstPoint.x, firstPoint.y)
        ctx.lineTo(e.clientX, e.clientY)
        ctx.stroke()
        const dx = e.clientX - firstPoint.x
        const dy = e.clientY - firstPoint.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        distLine.style.display = 'block'
        showTooltip(e.clientX, e.clientY, `Δx:${Math.abs(Math.round(dx))} Δy:${Math.abs(Math.round(dy))} dist:${Math.round(dist)}px`)
      } else {
        showTooltip(e.clientX, e.clientY, `x:${Math.round(e.clientX)} y:${Math.round(e.clientY)}`)
      }
    }
  }

  function onClick(e: MouseEvent) {
    e.preventDefault()
    e.stopPropagation()

    if (mode === 'element') {
      if (!hoveredElement) return
      const el = hoveredElement
      const rect = el.getBoundingClientRect()
      const cs = window.getComputedStyle(el)
      const data = {
        url: location.href,
        mode: 'element' as const,
        tagName: el.tagName.toLowerCase(),
        selector: cssSelector(el),
        xpath: xPath(el),
        rect: { width: Math.round(rect.width), height: Math.round(rect.height) },
        margin: [
          Math.round(parseFloat(cs.marginTop)), Math.round(parseFloat(cs.marginRight)),
          Math.round(parseFloat(cs.marginBottom)), Math.round(parseFloat(cs.marginLeft)),
        ] as [number, number, number, number],
        padding: [
          Math.round(parseFloat(cs.paddingTop)), Math.round(parseFloat(cs.paddingRight)),
          Math.round(parseFloat(cs.paddingBottom)), Math.round(parseFloat(cs.paddingLeft)),
        ] as [number, number, number, number],
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
      }
      chrome.runtime.sendMessage({ type: 'pixelruler-save-measurement', data })
      flashSavedFeedback(e.clientX, e.clientY)
      return
    }

    if (!firstPoint) {
      firstPoint = { x: e.clientX, y: e.clientY }
      const dot = document.createElement('div')
      dot.className = '__pixelruler-dot'
      dot.style.cssText = `position:fixed;left:${e.clientX - 4}px;top:${e.clientY - 4}px;width:8px;height:8px;border-radius:50%;background:#F59E0B;z-index:2147483647;pointer-events:none;`
      document.body.appendChild(dot)
    } else {
      const dx = e.clientX - firstPoint.x
      const dy = e.clientY - firstPoint.y
      const dist = Math.round(Math.sqrt(dx * dx + dy * dy))
      chrome.runtime.sendMessage({
        type: 'pixelruler-save-measurement',
        data: {
          url: location.href,
          mode: 'distance' as const,
          distance: { dx: Math.round(Math.abs(dx)), dy: Math.round(Math.abs(dy)), dist },
        },
      })
      flashSavedFeedback(e.clientX, e.clientY)

      firstPoint = null
      for (const dot of document.querySelectorAll('.__pixelruler-dot')) dot.remove()
      const ctx = distLine.getContext('2d')!
      ctx.clearRect(0, 0, distLine.width, distLine.height)
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') cleanup()
  }

  function cleanup() {
    overlay.remove()
    tooltip.remove()
    highlight.remove()
    distLine.remove()
    for (const dot of document.querySelectorAll('.__pixelruler-dot')) dot.remove()
    document.removeEventListener('mousemove', onMouseMove, true)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('keydown', onKeyDown, true)
    ;(window as any).__pixelrulerActive = false
  }

  document.addEventListener('mousemove', onMouseMove, true)
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKeyDown, true)
}

function stopRuler() {
  document.getElementById('__pixelruler-overlay')?.remove()
  document.getElementById('__pixelruler-tooltip')?.remove()
  document.getElementById('__pixelruler-highlight')?.remove()
  document.getElementById('__pixelruler-canvas')?.remove()
  for (const dot of document.querySelectorAll('.__pixelruler-dot')) dot.remove()
  ;(window as any).__pixelrulerActive = false
}
