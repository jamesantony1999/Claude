import React, { useState, useEffect } from 'react'
import { useToast, EmptyState } from '@chrome-utils/ui'

interface CaptureRecord {
  id: string
  dataUrl: string
  filename: string
  timestamp: number
  type: 'visible' | 'full'
}

const STORAGE_KEY = 'pagecapture-history'
const MAX_HISTORY = 10

async function loadHistory(): Promise<CaptureRecord[]> {
  if (typeof chrome === 'undefined' || !chrome.storage) return []
  const r = await chrome.storage.local.get(STORAGE_KEY)
  return (r[STORAGE_KEY] as CaptureRecord[]) ?? []
}

async function saveHistory(h: CaptureRecord[]): Promise<void> {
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
    if (typeof chrome === 'undefined' || !chrome.tabs) {
      show('Extension APIs unavailable', 'error'); return
    }
    setCapturing(true)
    try {
      const dataUrl = await chrome.tabs.captureVisibleTab(undefined, { format: 'png' })
      await addCapture(dataUrl, 'visible')
      setPreview(dataUrl)
      show('Screenshot captured!', 'success')
    } catch {
      show('Cannot capture this page. Try on a regular webpage.', 'error')
    } finally {
      setCapturing(false)
    }
  }

  async function captureFullPage() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
      show('Extension APIs unavailable', 'error'); return
    }
    setCapturing(true)
    setProgress(0)
    try {
      const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!currentTab?.id) { show('No active tab', 'error'); setCapturing(false); return }

      const [{ result: dims }] = await chrome.scripting.executeScript({
        target: { tabId: currentTab.id },
        func: () => ({
          scrollHeight: document.documentElement.scrollHeight,
          viewportHeight: window.innerHeight,
          viewportWidth: window.innerWidth,
          devicePixelRatio: window.devicePixelRatio || 1,
        }),
      })

      if (!dims) throw new Error('Could not get page dimensions')

      const { scrollHeight, viewportHeight, devicePixelRatio } = dims
      const steps = Math.ceil(scrollHeight / viewportHeight)
      const captures: string[] = []

      for (let i = 0; i < steps; i++) {
        const scrollY = i * viewportHeight
        await chrome.scripting.executeScript({
          target: { tabId: currentTab.id },
          func: (y: number) => window.scrollTo(0, y),
          args: [scrollY],
        })
        await new Promise<void>((r) => setTimeout(r, 350))
        const dataUrl = await chrome.tabs.captureVisibleTab(undefined, { format: 'png' })
        captures.push(dataUrl)
        setProgress(Math.round(((i + 1) / steps) * 100))
      }

      // Reset scroll
      await chrome.scripting.executeScript({
        target: { tabId: currentTab.id },
        func: () => window.scrollTo(0, 0),
      })

      const stitched = await stitchImages(captures, viewportHeight, scrollHeight, dims.viewportWidth, devicePixelRatio)
      await addCapture(stitched, 'full')
      setPreview(stitched)
      show('Full page captured!', 'success')
    } catch {
      show('Full-page capture failed. Some pages may not support this.', 'error')
    } finally {
      setCapturing(false)
      setProgress(0)
    }
  }

  async function stitchImages(
    captures: string[],
    viewportHeight: number,
    totalHeight: number,
    viewportWidth: number,
    dpr: number
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas')
      const pw = Math.round(viewportWidth * dpr)
      const ph = Math.round(totalHeight * dpr)
      const pvh = Math.round(viewportHeight * dpr)
      canvas.width = pw
      canvas.height = Math.min(ph, 32000)
      const ctx = canvas.getContext('2d')!

      let loaded = 0
      const images: HTMLImageElement[] = new Array(captures.length)

      captures.forEach((src, i) => {
        const img = new Image()
        img.onload = () => {
          images[i] = img
          if (++loaded < captures.length) return

          for (let j = 0; j < images.length; j++) {
            const y = j * pvh
            if (y >= canvas.height) break
            const isLast = j === images.length - 1
            if (isLast) {
              const captured = j * pvh
              const remaining = ph - captured
              const srcY = pvh - remaining
              if (srcY >= 0 && remaining > 0) {
                ctx.drawImage(images[j], 0, srcY, pw, remaining, 0, y, pw, Math.min(remaining, canvas.height - y))
              } else {
                ctx.drawImage(images[j], 0, 0, pw, pvh, 0, y, pw, Math.min(pvh, canvas.height - y))
              }
            } else {
              ctx.drawImage(images[j], 0, 0, pw, pvh, 0, y, pw, Math.min(pvh, canvas.height - y))
            }
          }
          resolve(canvas.toDataURL('image/png'))
        }
        img.onerror = reject
        img.src = src
      })
    })
  }

  async function addCapture(dataUrl: string, type: 'visible' | 'full') {
    const record: CaptureRecord = {
      id: Date.now().toString(36),
      dataUrl,
      filename: `${filename || 'screenshot'}-${Date.now()}`,
      timestamp: Date.now(),
      type,
    }
    const updated = [record, ...history].slice(0, MAX_HISTORY)
    setHistory(updated)
    await saveHistory(updated)
  }

  async function download(record: CaptureRecord, format: 'png' | 'jpg') {
    const a = document.createElement('a')
    if (format === 'jpg') {
      const canvas = document.createElement('canvas')
      const img = new Image()
      await new Promise<void>((r) => { img.onload = () => r(); img.src = record.dataUrl })
      canvas.width = img.width; canvas.height = img.height
      canvas.getContext('2d')!.drawImage(img, 0, 0)
      a.href = canvas.toDataURL('image/jpeg', 0.95)
    } else {
      a.href = record.dataUrl
    }
    a.download = `${record.filename}.${format}`
    a.click()
  }

  async function copyCapture(record: CaptureRecord) {
    const img = new Image()
    img.src = record.dataUrl
    await new Promise<void>((r) => { img.onload = () => r() })
    const canvas = document.createElement('canvas')
    canvas.width = img.width; canvas.height = img.height
    canvas.getContext('2d')!.drawImage(img, 0, 0)
    canvas.toBlob(async (blob) => {
      if (!blob) return
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        show('Copied!', 'success')
      } catch {
        show('Copy failed', 'error')
      }
    })
  }

  async function deleteRecord(id: string) {
    const updated = history.filter((h) => h.id !== id)
    setHistory(updated)
    await saveHistory(updated)
  }

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">P</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">PageCapture</span>
        <div className="ml-auto flex gap-1">
          {(['capture', 'history'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors capitalize ${tab === t ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'capture' ? (
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">Filename</label>
            <input value={filename} onChange={(e) => setFilename(e.target.value.replace(/[^a-z0-9-_]/gi, '-'))}
              className="w-full h-8 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]"
              placeholder="screenshot" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={captureVisible} disabled={capturing}
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] hover:border-[var(--accent)] disabled:opacity-50 transition-colors text-left">
              <div className="text-2xl mb-2">📷</div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Visible Area</p>
              <p className="text-xs text-[var(--text-secondary)]">Current viewport</p>
            </button>
            <button onClick={captureFullPage} disabled={capturing}
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] hover:border-[var(--accent)] disabled:opacity-50 transition-colors text-left">
              <div className="text-2xl mb-2">📄</div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Full Page</p>
              <p className="text-xs text-[var(--text-secondary)]">Scroll & stitch</p>
            </button>
          </div>

          {capturing && (
            <div className="p-3 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)]">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[var(--text-secondary)]">Capturing full page...</span>
                <span className="text-[var(--accent)] font-medium">{progress}%</span>
              </div>
              <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                <div className="h-full bg-[var(--accent)] rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {preview && (
            <div className="p-2 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)]">
              <p className="text-xs text-[var(--text-secondary)] mb-1.5">Preview</p>
              <img src={preview} alt="Screenshot preview" className="w-full rounded border border-[var(--border)] max-h-32 object-contain" />
              {history[0] && (
                <div className="flex gap-1.5 mt-2">
                  <button onClick={() => download(history[0], 'png')} className="flex-1 h-7 text-xs bg-[var(--accent)] text-white rounded-lg hover:opacity-90">↓ PNG</button>
                  <button onClick={() => download(history[0], 'jpg')} className="flex-1 h-7 text-xs bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg hover:border-[var(--accent)]">↓ JPG</button>
                  <button onClick={() => copyCapture(history[0])} className="flex-1 h-7 text-xs bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg hover:border-[var(--accent)]">Copy</button>
                </div>
              )}
            </div>
          )}

          <div className="p-2.5 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)]">
            Full-page capture scrolls and stitches multiple screenshots. Fixed elements, lazy-loaded images, and pages that change while scrolling may not render perfectly.
          </div>
        </div>
      ) : (
        <div className="p-3 overflow-y-auto" style={{ maxHeight: 400 }}>
          {history.length === 0 ? (
            <EmptyState title="No captures yet" description="Capture a screenshot to see it here." />
          ) : (
            <div className="space-y-2">
              {history.map((record) => (
                <div key={record.id} className="p-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)]">
                  <div className="flex gap-2 items-start">
                    <img src={record.dataUrl} alt="Preview"
                      className="w-16 h-12 object-cover rounded border border-[var(--border)] flex-shrink-0 cursor-pointer hover:opacity-80"
                      onClick={() => setPreview(record.dataUrl)} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">{record.filename}</p>
                      <p className="text-xs text-[var(--text-tertiary)]">
                        {record.type === 'full' ? 'Full page' : 'Visible'} · {new Date(record.timestamp).toLocaleString()}
                      </p>
                      <div className="flex gap-1 mt-1.5">
                        <button onClick={() => download(record, 'png')} className="h-5 px-1.5 text-xs bg-[var(--accent)] text-white rounded hover:opacity-90">PNG</button>
                        <button onClick={() => download(record, 'jpg')} className="h-5 px-1.5 text-xs bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] rounded hover:border-[var(--accent)]">JPG</button>
                        <button onClick={() => copyCapture(record)} className="h-5 px-1.5 text-xs bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] rounded hover:border-[var(--accent)]">Copy</button>
                        <button onClick={() => deleteRecord(record.id)} className="h-5 px-1.5 text-xs text-red-500 hover:bg-red-50 rounded">✕</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={async () => { setHistory([]); await saveHistory([]); setPreview(null) }}
                className="w-full h-7 text-xs text-red-500 hover:bg-red-50 rounded-lg">
                Clear All History
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
