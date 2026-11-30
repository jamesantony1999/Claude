import React, { useState } from 'react'
import { useToast } from '@chrome-utils/ui'

type CaptureStatus = 'idle' | 'capturing' | 'done' | 'error'
type Format = 'png' | 'jpeg'

interface PageInfo {
  scrollHeight: number
  scrollWidth: number
  viewportHeight: number
  viewportWidth: number
}

export default function App() {
  const { show } = useToast()
  const [status, setStatus] = useState<CaptureStatus>('idle')
  const [progress, setProgress] = useState(0)
  const [format, setFormat] = useState<Format>('png')
  const [quality, setQuality] = useState(90)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null)
  const MAX_CANVAS_HEIGHT = 32000

  async function getPageInfo(tabId: number): Promise<PageInfo> {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => ({
        scrollHeight: document.documentElement.scrollHeight,
        scrollWidth: document.documentElement.scrollWidth,
        viewportHeight: window.innerHeight,
        viewportWidth: window.innerWidth,
      }),
    })
    return results[0].result as PageInfo
  }

  async function scrollTo(tabId: number, y: number): Promise<void> {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (scrollY: number) => { window.scrollTo(0, scrollY) },
      args: [y],
    })
    await new Promise(r => setTimeout(r, 150))
  }

  async function captureFullPage() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.scripting) {
      show('Extension APIs unavailable', 'error')
      return
    }

    setStatus('capturing')
    setProgress(0)
    setPreviewUrl(null)

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id || !tab.windowId) { show('No active tab', 'error'); setStatus('error'); return }
      const tabId = tab.id

      const info = await getPageInfo(tabId)
      setPageInfo(info)
      const totalHeight = Math.min(info.scrollHeight, MAX_CANVAS_HEIGHT)
      const slices: string[] = []
      const sliceHeights: number[] = []

      let scrollY = 0
      while (scrollY < totalHeight) {
        await scrollTo(tabId, scrollY)
        const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' })
        const remaining = totalHeight - scrollY
        const sliceH = Math.min(info.viewportHeight, remaining)
        slices.push(dataUrl)
        sliceHeights.push(sliceH)
        setProgress(Math.round((scrollY / totalHeight) * 90))
        scrollY += info.viewportHeight
      }

      await scrollTo(tabId, 0)
      setProgress(92)

      const canvas = document.createElement('canvas')
      canvas.width = info.viewportWidth
      canvas.height = totalHeight
      const ctx = canvas.getContext('2d')!

      let yOffset = 0
      for (let i = 0; i < slices.length; i++) {
        await new Promise<void>((resolve) => {
          const img = new Image()
          img.onload = () => {
            const sliceH = sliceHeights[i]
            ctx.drawImage(img, 0, 0, img.naturalWidth, sliceH, 0, yOffset, canvas.width, sliceH)
            yOffset += sliceH
            resolve()
          }
          img.src = slices[i]
        })
        setProgress(92 + Math.round((i / slices.length) * 7))
      }

      setProgress(99)
      const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png'
      const q = format === 'jpeg' ? quality / 100 : undefined
      const finalUrl = canvas.toDataURL(mimeType, q)
      setPreviewUrl(finalUrl)
      setStatus('done')
      setProgress(100)
    } catch (err) {
      show('Capture failed: ' + (err as Error).message, 'error')
      setStatus('error')
    }
  }

  async function downloadCapture() {
    if (!previewUrl) return
    const ext = format === 'jpeg' ? 'jpg' : 'png'
    const filename = `pagecapture-${Date.now()}.${ext}`
    if (typeof chrome !== 'undefined' && chrome.downloads) {
      await chrome.downloads.download({ url: previewUrl, filename })
      show('Saved!', 'success')
    } else {
      const a = document.createElement('a')
      a.href = previewUrl
      a.download = filename
      a.click()
    }
  }

  async function copyCapture() {
    if (!previewUrl) return
    const res = await fetch(previewUrl)
    const blob = await res.blob()
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      show('Copied!', 'success')
    } catch {
      show('Copy failed', 'error')
    }
  }

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 320, minHeight: 360 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">P</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">PageCapture</span>
      </div>

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {(['png', 'jpeg'] as Format[]).map(f => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={`p-2.5 rounded-xl border text-left transition-colors ${format === f ? 'border-[var(--accent)] bg-[var(--accent)]/5' : 'border-[var(--border)]'}`}
            >
              <p className={`text-xs font-medium ${format === f ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                {f.toUpperCase()}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">{f === 'png' ? 'Lossless' : 'Smaller file'}</p>
            </button>
          ))}
        </div>

        {format === 'jpeg' && (
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">Quality: {quality}%</label>
            <input
              type="range" min={50} max={100} value={quality}
              onChange={e => setQuality(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        )}

        <div className="p-3 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)] text-xs text-[var(--text-secondary)] space-y-1">
          <p className="font-medium text-[var(--text-primary)]">How it works</p>
          <p>Scrolls page and stitches viewport slices into one full-page screenshot. Max height: {MAX_CANVAS_HEIGHT.toLocaleString()}px.</p>
        </div>

        {status === 'capturing' && (
          <div>
            <div className="flex justify-between text-xs text-[var(--text-secondary)] mb-1">
              <span>Capturing...</span><span>{progress}%</span>
            </div>
            <div className="h-2 bg-[var(--bg-tertiary)] rounded-full overflow-hidden">
              <div className="h-full bg-[var(--accent)] transition-all rounded-full" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {status === 'done' && previewUrl && pageInfo && (
          <div className="space-y-2">
            <img src={previewUrl} alt="Preview" className="w-full rounded-lg border border-[var(--border)] object-cover" style={{ maxHeight: 120 }} />
            <p className="text-xs text-[var(--text-secondary)] text-center">
              {pageInfo.viewportWidth} × {Math.min(pageInfo.scrollHeight, MAX_CANVAS_HEIGHT)}px
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={copyCapture} className="h-8 text-xs font-medium bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg hover:border-[var(--accent)] transition-colors">
                Copy
              </button>
              <button onClick={downloadCapture} className="h-8 text-xs font-medium bg-[var(--accent)] text-white rounded-lg hover:opacity-90 transition-opacity">
                Download
              </button>
            </div>
          </div>
        )}

        {(status === 'idle' || status === 'error' || status === 'done') && (
          <button
            onClick={captureFullPage}
            className="w-full h-10 text-sm font-medium bg-[var(--accent)] text-white rounded-xl hover:opacity-90 transition-opacity"
          >
            {status === 'done' ? '📷 Capture Again' : '📷 Capture Full Page'}
          </button>
        )}
      </div>
    </div>
  )
}
