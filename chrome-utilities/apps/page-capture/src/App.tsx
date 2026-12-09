import React, { useState, useEffect } from 'react'
import { useToast, EmptyState } from '@chrome-utils/ui'

interface CaptureRecord { id: string; dataUrl: string; filename: string; timestamp: number; type: 'visible' | 'full' }

const STORAGE_KEY = 'pagecapture-history'
const MAX_HISTORY = 10
const BLUE = '#2563EB'

async function loadHistory(): Promise<CaptureRecord[]> {
  if (typeof chrome === 'undefined' || !chrome.storage) return []
  const r = await chrome.storage.local.get(STORAGE_KEY)
  return (r[STORAGE_KEY] as CaptureRecord[]) ?? []
}
async function saveHistory(h: CaptureRecord[]) {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [STORAGE_KEY]: h })
}

export default function App() {
  const { show } = useToast()
  const [capturing, setCapturing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [history, setHistory] = useState<CaptureRecord[]>([])
  const [filename, setFilename] = useState('screenshot')
  const [tab, setTab] = useState<'capture' | 'history'>('capture')
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => { loadHistory().then(setHistory) }, [])

  async function captureVisible() {
    if (typeof chrome === 'undefined' || !chrome.tabs) { show('Extension APIs unavailable', 'error'); return }
    setCapturing(true)
    try {
      const dataUrl = await chrome.tabs.captureVisibleTab(undefined, { format: 'png' })
      await addCapture(dataUrl, 'visible'); setPreview(dataUrl); show('Captured!', 'success')
    } catch { show('Cannot capture this page', 'error') } finally { setCapturing(false) }
  }

  async function captureFullPage() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) { show('Extension APIs unavailable', 'error'); return }
    setCapturing(true); setProgress(0)
    try {
      const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!currentTab?.id) { show('No active tab', 'error'); setCapturing(false); return }
      const [{ result: dims }] = await chrome.scripting.executeScript({ target: { tabId: currentTab.id }, func: () => ({ scrollHeight: document.documentElement.scrollHeight, viewportHeight: window.innerHeight, viewportWidth: window.innerWidth, devicePixelRatio: window.devicePixelRatio || 1 }) })
      if (!dims) throw new Error()
      const { scrollHeight, viewportHeight, devicePixelRatio } = dims
      const steps = Math.ceil(scrollHeight / viewportHeight); const captures: string[] = []
      for (let i = 0; i < steps; i++) {
        const scrollY = i * viewportHeight
        await chrome.scripting.executeScript({ target: { tabId: currentTab.id }, func: (y: number) => window.scrollTo(0, y), args: [scrollY] })
        await new Promise<void>((r) => setTimeout(r, 350))
        captures.push(await chrome.tabs.captureVisibleTab(undefined, { format: 'png' }))
        setProgress(Math.round(((i + 1) / steps) * 100))
      }
      await chrome.scripting.executeScript({ target: { tabId: currentTab.id }, func: () => window.scrollTo(0, 0) })
      const stitched = await stitchImages(captures, viewportHeight, scrollHeight, dims.viewportWidth, devicePixelRatio)
      await addCapture(stitched, 'full'); setPreview(stitched); show('Full page captured!', 'success')
    } catch { show('Full-page capture failed', 'error') } finally { setCapturing(false); setProgress(0) }
  }

  async function stitchImages(captures: string[], viewportHeight: number, totalHeight: number, viewportWidth: number, dpr: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas')
      const pw = Math.round(viewportWidth * dpr), ph = Math.round(totalHeight * dpr), pvh = Math.round(viewportHeight * dpr)
      canvas.width = pw; canvas.height = Math.min(ph, 32000)
      const ctx = canvas.getContext('2d')!; let loaded = 0
      const images: HTMLImageElement[] = new Array(captures.length)
      captures.forEach((src, i) => {
        const img = new Image()
        img.onload = () => { images[i] = img; if (++loaded < captures.length) return; for (let j = 0; j < images.length; j++) { const y = j * pvh; if (y >= canvas.height) break; ctx.drawImage(images[j], 0, 0, pw, pvh, 0, y, pw, Math.min(pvh, canvas.height - y)) }; resolve(canvas.toDataURL('image/png')) }
        img.onerror = reject; img.src = src
      })
    })
  }

  async function addCapture(dataUrl: string, type: 'visible' | 'full') {
    const record: CaptureRecord = { id: Date.now().toString(36), dataUrl, filename: `${filename || 'screenshot'}-${Date.now()}`, timestamp: Date.now(), type }
    const updated = [record, ...history].slice(0, MAX_HISTORY); setHistory(updated); await saveHistory(updated)
  }

  async function download(record: CaptureRecord, format: 'png' | 'jpg') {
    const a = document.createElement('a')
    if (format === 'jpg') {
      const canvas = document.createElement('canvas'); const img = new Image()
      await new Promise<void>((r) => { img.onload = () => r(); img.src = record.dataUrl })
      canvas.width = img.width; canvas.height = img.height; canvas.getContext('2d')!.drawImage(img, 0, 0)
      a.href = canvas.toDataURL('image/jpeg', 0.95)
    } else { a.href = record.dataUrl }
    a.download = `${record.filename}.${format}`; a.click()
  }

  async function copyCapture(record: CaptureRecord) {
    const img = new Image(); img.src = record.dataUrl
    await new Promise<void>((r) => { img.onload = () => r() })
    const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height; canvas.getContext('2d')!.drawImage(img, 0, 0)
    canvas.toBlob(async (blob) => {
      if (!blob) return
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); show('Copied!', 'success') }
      catch { show('Copy failed', 'error') }
    })
  }

  async function deleteRecord(id: string) { const u = history.filter((h) => h.id !== id); setHistory(u); await saveHistory(u) }

  const TABS = [{ id: 'capture', label: 'Capture' }, { id: 'history', label: 'History' }] as const
  const MODES = [
    { label: 'Visible Part', icon: '🖥', action: captureVisible },
    { label: 'Full Page', icon: '📄', action: captureFullPage },
  ]

  return (
    <div style={{ width: 380, minHeight: 520, background: '#fff', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 0', borderBottom: '1px solid #E8ECF4' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EBF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📷</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>PageCapture</div>
            <div style={{ fontSize: 11, color: '#6B7280' }}>Screenshot & Save</div>
          </div>
        </div>
        <div style={{ display: 'flex' }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ flex: 1, height: 36, fontSize: 13, fontWeight: tab === t.id ? 600 : 400, color: tab === t.id ? BLUE : '#6B7280', background: 'none', border: 'none', cursor: 'pointer', borderBottom: tab === t.id ? `2px solid ${BLUE}` : '2px solid transparent' }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'capture' ? (
        <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Filename */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Filename</div>
            <input value={filename} onChange={(e) => setFilename(e.target.value.replace(/[^a-z0-9-_]/gi, '-'))}
              style={{ width: '100%', height: 38, padding: '0 12px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827', boxSizing: 'border-box' }} />
          </div>

          {/* Mode cards */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 10 }}>Capture Mode</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {MODES.map((m) => (
                <button key={m.label} onClick={m.action} disabled={capturing}
                  style={{ padding: '20px 12px', borderRadius: 10, border: '1.5px solid #E8ECF4', background: '#F8FAFC', cursor: capturing ? 'not-allowed' : 'pointer', opacity: capturing ? .5 : 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, transition: 'border-color .15s' }}>
                  <span style={{ fontSize: 28 }}>{m.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Progress */}
          {capturing && (
            <div style={{ background: '#F0F7FF', border: '1px solid #BFDBFE', borderRadius: 10, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: BLUE, fontWeight: 500, marginBottom: 8 }}>
                <span>Capturing full page…</span><span>{progress}%</span>
              </div>
              <div style={{ height: 6, background: '#DBEAFE', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: BLUE, borderRadius: 3, width: `${progress}%`, transition: 'width .3s' }} />
              </div>
            </div>
          )}

          {/* Preview */}
          {preview && !capturing && (
            <div style={{ border: '1px solid #E8ECF4', borderRadius: 10, overflow: 'hidden', background: '#F8FAFC' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #E8ECF4' }}>
                <span style={{ fontSize: 12, fontWeight: 500, color: '#6B7280' }}>Preview</span>
                <button onClick={() => setPreview(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: 14 }}>✕</button>
              </div>
              <img src={preview} alt="Preview" style={{ width: '100%', maxHeight: 130, objectFit: 'contain', background: '#fff' }} />
              {history[0] && (
                <div style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid #E8ECF4' }}>
                  <button onClick={() => download(history[0], 'png')} style={{ flex: 1, height: 32, fontSize: 12, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer' }}>↓ PNG</button>
                  <button onClick={() => download(history[0], 'jpg')} style={{ flex: 1, height: 32, fontSize: 12, border: '1px solid #E8ECF4', background: '#fff', borderRadius: 7, cursor: 'pointer', color: '#374151' }}>↓ JPG</button>
                  <button onClick={() => copyCapture(history[0])} style={{ flex: 1, height: 32, fontSize: 12, border: '1px solid #E8ECF4', background: '#fff', borderRadius: 7, cursor: 'pointer', color: '#374151' }}>Copy</button>
                </div>
              )}
            </div>
          )}

          <div style={{ fontSize: 11, color: '#9CA3AF', background: '#F8FAFC', border: '1px solid #E8ECF4', borderRadius: 8, padding: '8px 12px', lineHeight: 1.5 }}>
            Full-page capture scrolls and stitches multiple screenshots. Fixed elements and lazy-loaded images may not render perfectly.
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
          {history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#9CA3AF' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📷</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#6B7280' }}>No captures yet</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>Capture a screenshot to see it here.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {history.map((record) => (
                <div key={record.id} style={{ borderRadius: 10, border: '1px solid #E8ECF4', overflow: 'hidden', background: '#F8FAFC' }}>
                  <div style={{ display: 'flex', gap: 10, padding: 10, alignItems: 'flex-start' }}>
                    <img src={record.dataUrl} alt="Preview" style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6, border: '1px solid #E8ECF4', flexShrink: 0, cursor: 'pointer' }} onClick={() => setPreview(record.dataUrl)} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{record.filename}</div>
                      <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{record.type === 'full' ? '📄 Full page' : '📷 Visible'} · {new Date(record.timestamp).toLocaleString()}</div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        {(['png', 'jpg'] as const).map((f) => (
                          <button key={f} onClick={() => download(record, f)} style={{ height: 24, padding: '0 8px', fontSize: 11, fontWeight: 600, background: f === 'png' ? BLUE : '#fff', color: f === 'png' ? '#fff' : '#374151', border: f === 'png' ? 'none' : '1px solid #E8ECF4', borderRadius: 6, cursor: 'pointer' }}>{f.toUpperCase()}</button>
                        ))}
                        <button onClick={() => copyCapture(record)} style={{ height: 24, padding: '0 8px', fontSize: 11, background: '#fff', color: '#374151', border: '1px solid #E8ECF4', borderRadius: 6, cursor: 'pointer' }}>Copy</button>
                        <button onClick={() => deleteRecord(record.id)} style={{ height: 24, padding: '0 6px', fontSize: 11, background: 'none', color: '#EF4444', border: 'none', cursor: 'pointer' }}>✕</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={async () => { setHistory([]); await saveHistory([]); setPreview(null) }}
                style={{ height: 32, fontSize: 12, color: '#EF4444', background: 'none', border: '1px solid #FEE2E2', borderRadius: 8, cursor: 'pointer', marginTop: 4 }}>
                Clear All History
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
