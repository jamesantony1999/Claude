import React, { useState, useEffect } from 'react'
import { copyToClipboard } from '@chrome-utils/utilities'
import type { FontInfo } from './types'

const STORAGE_KEY = 'fontpeek-data'

async function getStoredFonts(): Promise<FontInfo[]> {
  if (typeof chrome === 'undefined' || !chrome.storage) return []
  const r = await chrome.storage.local.get(STORAGE_KEY)
  return (r[STORAGE_KEY] as FontInfo[]) ?? []
}

async function storeFonts(fonts: FontInfo[]): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [STORAGE_KEY]: fonts })
}


function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '32px 16px', color: '#9CA3AF' }}>
      {ToastEl}
      <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
      <p style={{ fontSize: 13, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>{title}</p>
      {description && <p style={{ fontSize: 11 }}>{description}</p>}
    </div>
  )
}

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
  const [inspecting, setInspecting] = useState(false)
  const [current, setCurrent] = useState<FontInfo | null>(null)
  const [history, setHistory] = useState<FontInfo[]>([])
  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current')

  useEffect(() => {
    getStoredFonts().then(setHistory)
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      const handler = (msg: unknown) => {
        if (typeof msg === 'object' && msg !== null && 'type' in msg) {
          const m = msg as { type: string; data?: FontInfo }
          if (m.type === 'FONT_INFO' && m.data) {
            setCurrent(m.data)
            setHistory((prev) => {
              const updated = [
                m.data!,
                ...prev.filter(
                  (f) => f.fontFamily !== m.data!.fontFamily || f.fontSize !== m.data!.fontSize
                ),
              ].slice(0, 20)
              storeFonts(updated)
              return updated
            })
          } else if (m.type === 'INSPECTION_ENDED') {
            setInspecting(false)
          }
        }
      }
      chrome.runtime.onMessage.addListener(handler)
      return () => chrome.runtime.onMessage.removeListener(handler)
    }
  }, [])

  async function toggleInspection() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
      show('Extension APIs not available', 'error')
      return
    }
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id) { show('No active tab', 'error'); return }
      if (inspecting) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          func: stopInspection,
        })
        setInspecting(false)
      } else {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          func: startInspection,
        })
        setInspecting(true)
      }
    } catch {
      show('Cannot inspect this page', 'error')
    }
  }

  function copyAll() {
    if (!current) return
    const css = `font-family: ${current.fontFamily};
font-size: ${current.fontSize};
font-weight: ${current.fontWeight};
font-style: ${current.fontStyle};
line-height: ${current.lineHeight};
letter-spacing: ${current.letterSpacing};
color: ${current.color};
text-align: ${current.textAlign};`
    copyToClipboard(css).then((ok) =>
      show(ok ? 'CSS copied!' : 'Copy failed', ok ? 'success' : 'error')
    )
  }

  async function exportHistory() {
    const data = JSON.stringify(history, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'fontpeek-export.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col bg-[#ffffff]" style={{ width: 360, minHeight: 480 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#E8ECF4]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: '#2563EB' }}>F</div>
        <span className="text-sm font-semibold text-[#111827]">FontPeek</span>
        <div className="ml-auto flex gap-1">
          {(['current', 'history'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors capitalize ${activeTab === t ? 'bg-[#2563EB] text-white' : 'text-[#6B7280] hover:bg-[#F1F5F9]'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 border-b border-[#E8ECF4]">
        <button
          onClick={toggleInspection}
          className={`w-full h-9 text-sm font-medium rounded-lg transition-all ${
            inspecting
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'bg-[#2563EB] text-white hover:opacity-90'
          }`}
        >
          {inspecting ? '⬛ Stop Inspection' : '🔍 Start Inspection'}
        </button>
        {inspecting && (
          <p className="text-xs text-[#6B7280] mt-1.5 text-center">
            Click any element on the page to inspect its typography
          </p>
        )}
      </div>

      {activeTab === 'current' ? (
        <div className="flex-1 overflow-y-auto p-3">
          {!current ? (
            <EmptyState
              title="No element inspected"
              description="Click 'Start Inspection' then click any text element on the page."
            />
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-[#6B7280]">
                  &lt;{current.element}&gt;
                </span>
                <button onClick={copyAll} className="text-xs text-[#2563EB] hover:underline">
                  Copy all CSS
                </button>
              </div>
              {(
                [
                  ['Font Family', current.fontFamily],
                  ['Font Size', current.fontSize],
                  ['Font Weight', current.fontWeight],
                  ['Font Style', current.fontStyle],
                  ['Line Height', current.lineHeight],
                  ['Letter Spacing', current.letterSpacing],
                  ['Text Align', current.textAlign],
                  ['Text Decoration', current.textDecoration],
                  ['Text Transform', current.textTransform],
                  ['Font Variant', current.fontVariant],
                ] as [string, string][]
              ).map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFC] border border-[#E8ECF4]"
                >
                  <div>
                    <p className="text-xs text-[#9CA3AF]">{label}</p>
                    <p className="text-xs font-medium text-[#111827] font-mono">{value || '—'}</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(value).then(() => show('Copied!', 'success'))}
                    className="text-xs text-[#9CA3AF] hover:text-[#2563EB] px-1"
                  >
                    Copy
                  </button>
                </div>
              ))}
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFC] border border-[#E8ECF4]">
                <div className="flex items-center gap-2">
                  <div
                    className="h-6 w-6 rounded border border-[#E8ECF4]"
                    style={{ background: current.color }}
                  />
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Color</p>
                    <p className="text-xs font-medium text-[#111827] font-mono">{current.color}</p>
                  </div>
                </div>
                <button
                  onClick={() => copyToClipboard(current.color).then(() => show('Copied!', 'success'))}
                  className="text-xs text-[#9CA3AF] hover:text-[#2563EB] px-1"
                >
                  Copy
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3">
          {history.length === 0 ? (
            <EmptyState title="No history yet" description="Inspected fonts appear here." />
          ) : (
            <div className="space-y-1.5">
              <div className="flex justify-end mb-1">
                <button onClick={exportHistory} className="text-xs text-[#2563EB] hover:underline">
                  Export JSON
                </button>
              </div>
              {history.map((entry, i) => (
                <button
                  key={i}
                  onClick={() => { setCurrent(entry); setActiveTab('current') }}
                  className="w-full text-left p-2 rounded-lg bg-[#F8FAFC] border border-[#E8ECF4] hover:border-[#2563EB] transition-colors"
                >
                  <p className="text-xs font-medium text-[#111827] truncate">{entry.fontFamily}</p>
                  <p className="text-xs text-[#6B7280]">
                    {entry.fontSize} · {entry.fontWeight} · &lt;{entry.element}&gt;
                  </p>
                </button>
              ))}
              <button
                onClick={async () => {
                  setHistory([])
                  await storeFonts([])
                  show('History cleared', 'info')
                }}
                className="w-full h-7 text-xs text-red-500 hover:bg-red-50 rounded-lg"
              >
                Clear History
              </button>
            </div>
          )}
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

function startInspection() {
  if ((window as unknown as Record<string, unknown>).__fontpeekActive) return
  ;(window as unknown as Record<string, unknown>).__fontpeekActive = true

  const overlay = document.createElement('div')
  overlay.id = '__fontpeek-overlay'
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:2147483647;cursor:crosshair;pointer-events:auto;'
  document.body.appendChild(overlay)

  const highlight = document.createElement('div')
  highlight.id = '__fontpeek-highlight'
  highlight.style.cssText =
    'position:fixed;z-index:2147483646;pointer-events:none;background:rgba(139,92,246,0.15);border:2px solid #8B5CF6;border-radius:3px;transition:all 80ms;display:none;'
  document.body.appendChild(highlight)

  // document.elementFromPoint stops at the host of an open shadow root
  // rather than the real element rendered inside it; walk into nested
  // open shadow roots so hover/click report the actual node under the
  // cursor, not just its shadow host (e.g. many web-component widgets).
  function resolveDeepElement(x: number, y: number): Element | null {
    let el = document.elementFromPoint(x, y)
    while (el?.shadowRoot) {
      const inner = el.shadowRoot.elementFromPoint(x, y)
      if (!inner || inner === el) break
      el = inner
    }
    return el
  }

  function onMouseMove(e: MouseEvent) {
    overlay.style.pointerEvents = 'none'
    const el = resolveDeepElement(e.clientX, e.clientY)
    overlay.style.pointerEvents = 'auto'
    if (!el || el === overlay || el === highlight) return
    const rect = el.getBoundingClientRect()
    highlight.style.top = rect.top + 'px'
    highlight.style.left = rect.left + 'px'
    highlight.style.width = rect.width + 'px'
    highlight.style.height = rect.height + 'px'
    highlight.style.display = 'block'
  }

  function onClick(e: MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    overlay.style.pointerEvents = 'none'
    const el = resolveDeepElement(e.clientX, e.clientY)
    overlay.style.pointerEvents = 'auto'
    if (!el || el === overlay || el === highlight) return
    const cs = window.getComputedStyle(el)
    const info = {
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing,
      color: cs.color,
      textAlign: cs.textAlign,
      textDecoration: cs.textDecorationLine,
      textTransform: cs.textTransform,
      fontVariant: cs.fontVariant,
      element: el.tagName.toLowerCase(),
      timestamp: Date.now(),
    }
    chrome.runtime.sendMessage({ type: 'FONT_INFO', data: info })
    cleanup()
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') cleanup()
  }

  function cleanup() {
    overlay.remove()
    highlight.remove()
    document.removeEventListener('mousemove', onMouseMove, true)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('keydown', onKeyDown, true)
    ;(window as unknown as Record<string, unknown>).__fontpeekActive = false
    chrome.runtime.sendMessage({ type: 'INSPECTION_ENDED' })
  }

  document.addEventListener('mousemove', onMouseMove, true)
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKeyDown, true)
}

function stopInspection() {
  document.getElementById('__fontpeek-overlay')?.remove()
  document.getElementById('__fontpeek-highlight')?.remove()
  ;(window as unknown as Record<string, unknown>).__fontpeekActive = false
}
