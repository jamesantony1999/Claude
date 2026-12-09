import React, { useState } from 'react'
import EditorView from './EditorView'

type AnnotationMode = 'capture' | 'edit'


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
  const [mode, setMode] = useState<AnnotationMode>('capture')
  const [screenshot, setScreenshot] = useState<string | null>(null)
  const [capturing, setCapturing] = useState(false)

  async function captureVisible() {
    if (typeof chrome === 'undefined' || !chrome.tabs) {
      show('Extension APIs unavailable', 'error')
      return
    }
    setCapturing(true)
    try {
      const dataUrl = await chrome.tabs.captureVisibleTab(undefined, { format: 'png' })
      setScreenshot(dataUrl)
      setMode('edit')
    } catch {
      show('Cannot capture this page. Try on a regular webpage.', 'error')
    } finally {
      setCapturing(false)
    }
  }

  async function captureRegion() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
      show('Extension APIs unavailable', 'error')
      return
    }
    setCapturing(true)
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id) { show('No active tab', 'error'); setCapturing(false); return }
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: startRegionSelectInPage,
      })
      // Chrome destroys this popup the instant the user clicks the page to
      // start dragging, so there is no component left to receive a result.
      // The background service worker owns capture + crop and opens a
      // dedicated editor tab once the user finishes selecting a region.
      window.close()
    } catch {
      show('Cannot select region on this page', 'error')
      setCapturing(false)
    }
  }

  if (mode === 'edit' && screenshot) {
    return <EditorView screenshot={screenshot} onBack={() => { setMode('capture'); setScreenshot(null) }} />
  }

  return (
    <div className="flex flex-col bg-[#ffffff]" style={{ width: 340, minHeight: 300 }}>
      {ToastEl}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#E8ECF4]">
        <div className="h-7 w-7 rounded-lg bg-[#2563EB] flex items-center justify-center text-white text-sm font-bold">S</div>
        <span className="text-sm font-semibold text-[#111827]">SnapMark</span>
      </div>
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button onClick={captureVisible} disabled={capturing}
            className="p-4 rounded-xl border border-[#E8ECF4] bg-[#F8FAFC] hover:border-[#2563EB] disabled:opacity-50 transition-colors text-left">
            <div className="text-2xl mb-2">📷</div>
            <p className="text-sm font-medium text-[#111827]">Visible Area</p>
            <p className="text-xs text-[#6B7280]">Capture & annotate</p>
          </button>
          <button onClick={captureRegion} disabled={capturing}
            className="p-4 rounded-xl border border-[#E8ECF4] bg-[#F8FAFC] hover:border-[#2563EB] disabled:opacity-50 transition-colors text-left">
            <div className="text-2xl mb-2">✂️</div>
            <p className="text-sm font-medium text-[#111827]">Select Region</p>
            <p className="text-xs text-[#6B7280]">Draw to capture area</p>
          </button>
        </div>
        <div className="p-2.5 bg-[#F8FAFC] rounded-lg border border-[#E8ECF4] text-xs text-[#6B7280]">
          Screenshots require an active webpage. Browser internal pages (chrome://, about:) cannot be captured.
          Selecting a region opens the result in a new tab for annotation, since the popup closes as soon as you
          click into the page.
        </div>
      </div>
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

// Injected into the page via chrome.scripting.executeScript. Runs in an
// isolated world with access to chrome.runtime, but not to any state/imports
// from this module — it must be fully self-contained.
function startRegionSelectInPage() {
  if ((window as any).__snapmarkActive) return
  ;(window as any).__snapmarkActive = true

  const overlay = document.createElement('div')
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;cursor:crosshair;background:rgba(0,0,0,0.3);'
  const selection = document.createElement('div')
  selection.style.cssText = 'position:fixed;border:2px solid #F97316;background:rgba(249,115,22,0.1);display:none;z-index:2147483648;pointer-events:none;'
  const hint = document.createElement('div')
  hint.textContent = 'Drag to select a region · Esc to cancel'
  hint.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:6px 12px;border-radius:8px;font:12px/1.4 -apple-system,system-ui,sans-serif;z-index:2147483649;pointer-events:none;'
  document.body.appendChild(overlay)
  document.body.appendChild(selection)
  document.body.appendChild(hint)

  let startX = 0
  let startY = 0
  let dragging = false

  function cleanup() {
    overlay.remove()
    selection.remove()
    hint.remove()
    ;(window as any).__snapmarkActive = false
  }

  overlay.addEventListener('mousedown', (e) => {
    dragging = true
    startX = e.clientX
    startY = e.clientY
    selection.style.left = startX + 'px'
    selection.style.top = startY + 'px'
    selection.style.width = '0'
    selection.style.height = '0'
    selection.style.display = 'block'
  })

  overlay.addEventListener('mousemove', (e) => {
    if (!dragging) return
    const left = Math.min(startX, e.clientX)
    const top = Math.min(startY, e.clientY)
    const width = Math.abs(e.clientX - startX)
    const height = Math.abs(e.clientY - startY)
    selection.style.left = left + 'px'
    selection.style.top = top + 'px'
    selection.style.width = width + 'px'
    selection.style.height = height + 'px'
  })

  overlay.addEventListener('mouseup', (e) => {
    if (!dragging) return
    dragging = false
    const left = Math.min(startX, e.clientX)
    const top = Math.min(startY, e.clientY)
    const width = Math.abs(e.clientX - startX)
    const height = Math.abs(e.clientY - startY)

    if (width < 4 || height < 4) {
      cleanup()
      return
    }

    // Hide the overlay/selection BEFORE requesting a capture so they never
    // appear in the screenshot, then wait a couple of frames for the
    // browser to actually repaint without them before the background
    // script calls chrome.tabs.captureVisibleTab.
    overlay.style.display = 'none'
    selection.style.display = 'none'
    hint.style.display = 'none'

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        try {
          chrome.runtime.sendMessage({
            type: 'snapmark-region-selected',
            rect: { x: left, y: top, width, height },
            dpr: window.devicePixelRatio || 1,
          })
        } finally {
          cleanup()
        }
      })
    })
  })

  document.addEventListener('keydown', function onKey(e) {
    if (e.key === 'Escape') {
      document.removeEventListener('keydown', onKey)
      cleanup()
    }
  })
}
