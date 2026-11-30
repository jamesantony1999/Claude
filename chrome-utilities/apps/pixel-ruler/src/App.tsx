import React, { useState } from 'react'
import { useToast } from '@chrome-utils/ui'

export default function App() {
  const { show } = useToast()
  const [active, setActive] = useState(false)
  const [mode, setMode] = useState<'element' | 'distance'>('element')

  async function toggleRuler() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
      show('Extension APIs unavailable', 'error')
      return
    }
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id) { show('No active tab', 'error'); return }

      if (active) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: stopRuler,
        })
        setActive(false)
      } else {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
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

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 320, minHeight: 300 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">P</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">PixelRuler</span>
      </div>

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {(['element', 'distance'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`p-3 rounded-xl border text-left transition-colors ${mode === m ? 'border-[var(--accent)] bg-[var(--accent)]/5' : 'border-[var(--border)] hover:border-[var(--accent)]/50'}`}
            >
              <div className="text-xl mb-1">{m === 'element' ? '⬛' : '↔️'}</div>
              <p className={`text-xs font-medium ${mode === m ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                {m === 'element' ? 'Element' : 'Distance'}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {m === 'element' ? 'Hover to measure elements' : 'Click two points to measure'}
              </p>
            </button>
          ))}
        </div>

        <button
          onClick={toggleRuler}
          className={`w-full h-10 text-sm font-medium rounded-xl transition-all ${active
            ? 'bg-red-500 text-white hover:bg-red-600'
            : 'bg-[var(--accent)] text-white hover:opacity-90'}`}
        >
          {active ? '⬛ Stop Measuring' : '📐 Start Measuring'}
        </button>

        <div className="p-3 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)] space-y-1.5">
          <p className="text-xs font-medium text-[var(--text-secondary)]">How to use</p>
          <ul className="text-xs text-[var(--text-secondary)] space-y-1">
            <li>• {mode === 'element' ? 'Hover over any element to see its dimensions' : 'Click first point, then click second point'}</li>
            <li>• Press <kbd className="px-1 py-0.5 bg-[var(--bg-tertiary)] rounded text-xs">Esc</kbd> to stop</li>
            <li>• Measurements are in CSS pixels</li>
          </ul>
        </div>

        <div className="text-xs text-[var(--text-tertiary)] text-center">
          Note: Measurements show CSS pixels, not physical pixels. Device pixel ratio may differ.
        </div>
      </div>
    </div>
  )
}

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
        `DPR:${dpr}`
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
    if (mode === 'distance') {
      if (!firstPoint) {
        firstPoint = { x: e.clientX, y: e.clientY }
        const dot = document.createElement('div')
        dot.className = '__pixelruler-dot'
        dot.style.cssText = `position:fixed;left:${e.clientX - 4}px;top:${e.clientY - 4}px;width:8px;height:8px;border-radius:50%;background:#F59E0B;z-index:2147483647;pointer-events:none;`
        document.body.appendChild(dot)
      } else {
        firstPoint = null
        for (const dot of document.querySelectorAll('.__pixelruler-dot')) dot.remove()
        const ctx = distLine.getContext('2d')!
        ctx.clearRect(0, 0, distLine.width, distLine.height)
      }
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
