import React, { useState, useRef, useEffect } from 'react'
import { useToast } from '@chrome-utils/ui'

type Tool = 'arrow' | 'rect' | 'circle' | 'line' | 'pen' | 'highlight' | 'blur'
type AnnotationMode = 'capture' | 'edit'

interface Point { x: number; y: number }

interface Annotation {
  id: string
  tool: Tool
  color: string
  strokeWidth: number
  opacity: number
  points: Point[]
}

export default function App() {
  const { show } = useToast()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<AnnotationMode>('capture')
  const [screenshot, setScreenshot] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>('rect')
  const [color, setColor] = useState('#F97316')
  const [strokeWidth, setStrokeWidth] = useState(2)
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [undoStack, setUndoStack] = useState<Annotation[][]>([])
  const [drawing, setDrawing] = useState(false)
  const [currentAnn, setCurrentAnn] = useState<Annotation | null>(null)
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
      setAnnotations([])
      setUndoStack([])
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
      window.close()
    } catch {
      show('Cannot select region on this page', 'error')
      setCapturing(false)
    }
  }

  useEffect(() => {
    if (!screenshot || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')!
    const img = new Image()
    img.onload = () => {
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      ctx.drawImage(img, 0, 0)
      drawAnnotations(ctx, annotations)
    }
    img.src = screenshot
  }, [screenshot, annotations])

  function drawAnnotations(ctx: CanvasRenderingContext2D, anns: Annotation[]) {
    for (const ann of anns) {
      ctx.save()
      ctx.globalAlpha = ann.opacity
      ctx.strokeStyle = ann.color
      ctx.fillStyle = ann.color
      ctx.lineWidth = ann.strokeWidth
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      if (ann.points.length < 2) { ctx.restore(); continue }
      const p0 = ann.points[0]
      const p1 = ann.points[ann.points.length - 1]

      switch (ann.tool) {
        case 'rect':
          ctx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y)
          break
        case 'circle': {
          const rx = Math.abs(p1.x - p0.x) / 2
          const ry = Math.abs(p1.y - p0.y) / 2
          ctx.beginPath()
          ctx.ellipse(p0.x + (p1.x - p0.x) / 2, p0.y + (p1.y - p0.y) / 2, rx, ry, 0, 0, 2 * Math.PI)
          ctx.stroke()
          break
        }
        case 'line':
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
          break
        case 'arrow': {
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
          const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x)
          const size = ann.strokeWidth * 4 + 6
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p1.x - size * Math.cos(angle - 0.4), p1.y - size * Math.sin(angle - 0.4))
          ctx.lineTo(p1.x - size * Math.cos(angle + 0.4), p1.y - size * Math.sin(angle + 0.4))
          ctx.closePath()
          ctx.fill()
          break
        }
        case 'pen':
          ctx.beginPath()
          ctx.moveTo(ann.points[0].x, ann.points[0].y)
          for (const pt of ann.points.slice(1)) ctx.lineTo(pt.x, pt.y)
          ctx.stroke()
          break
        case 'highlight':
          ctx.globalAlpha = 0.3
          ctx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y)
          break
        case 'blur': {
          const bx = Math.min(p0.x, p1.x)
          const by = Math.min(p0.y, p1.y)
          const bw = Math.abs(p1.x - p0.x)
          const bh = Math.abs(p1.y - p0.y)
          if (bw > 0 && bh > 0) {
            ctx.filter = 'blur(10px)'
            ctx.drawImage(canvasRef.current!, bx, by, bw, bh, bx, by, bw, bh)
            ctx.filter = 'none'
          }
          break
        }
      }
      ctx.restore()
    }
  }

  function getPoint(e: React.MouseEvent<HTMLCanvasElement>): Point {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  function onMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    const pt = getPoint(e)
    setCurrentAnn({ id: Date.now().toString(), tool, color, strokeWidth, opacity: 1, points: [pt] })
    setDrawing(true)
  }

  function onMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!drawing || !currentAnn || !screenshot) return
    const pt = getPoint(e)
    const updated = { ...currentAnn, points: tool === 'pen' ? [...currentAnn.points, pt] : [currentAnn.points[0], pt] }
    setCurrentAnn(updated)

    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const img = new Image()
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
      drawAnnotations(ctx, [...annotations, updated])
    }
    img.src = screenshot
  }

  function onMouseUp() {
    if (!drawing || !currentAnn) return
    setUndoStack((prev) => [...prev, annotations])
    setAnnotations((prev) => [...prev, currentAnn])
    setCurrentAnn(null)
    setDrawing(false)
  }

  function handleUndo() {
    if (undoStack.length === 0) return
    const prev = undoStack[undoStack.length - 1]
    setAnnotations(prev)
    setUndoStack((stack) => stack.slice(0, -1))
  }

  function download(format: 'png' | 'jpg') {
    const canvas = canvasRef.current
    if (!canvas) return
    const a = document.createElement('a')
    a.href = format === 'jpg' ? canvas.toDataURL('image/jpeg', 0.95) : canvas.toDataURL('image/png')
    a.download = `snapmark-${Date.now()}.${format}`
    a.click()
  }

  async function copyImage() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(async (blob) => {
      if (!blob) return
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        show('Copied!', 'success')
      } catch {
        show('Copy failed - browser may not support image clipboard', 'error')
      }
    })
  }

  const tools: { id: Tool; icon: string; label: string }[] = [
    { id: 'arrow', icon: '→', label: 'Arrow' },
    { id: 'rect', icon: '□', label: 'Rectangle' },
    { id: 'circle', icon: '○', label: 'Circle' },
    { id: 'line', icon: '/', label: 'Line' },
    { id: 'pen', icon: '✏', label: 'Draw' },
    { id: 'highlight', icon: '■', label: 'Highlight' },
    { id: 'blur', icon: '◫', label: 'Blur' },
  ]

  if (mode === 'capture') {
    return (
      <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 340, minHeight: 300 }}>
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
          <div className="h-7 w-7 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">S</div>
          <span className="text-sm font-semibold text-[var(--text-primary)]">SnapMark</span>
        </div>
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={captureVisible} disabled={capturing}
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] hover:border-[var(--accent)] disabled:opacity-50 transition-colors text-left">
              <div className="text-2xl mb-2">📷</div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Visible Area</p>
              <p className="text-xs text-[var(--text-secondary)]">Capture & annotate</p>
            </button>
            <button onClick={captureRegion} disabled={capturing}
              className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] hover:border-[var(--accent)] disabled:opacity-50 transition-colors text-left">
              <div className="text-2xl mb-2">✂️</div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Select Region</p>
              <p className="text-xs text-[var(--text-secondary)]">Draw to capture area</p>
            </button>
          </div>
          <div className="p-2.5 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)]">
            Screenshots require an active webpage. Browser internal pages (chrome://, about:) cannot be captured.
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 480, minHeight: 500 }}>
      <div className="flex items-center gap-2 px-4 py-2 border-b border-[var(--border)]">
        <div className="h-6 w-6 rounded bg-[var(--accent)] flex items-center justify-center text-white text-xs font-bold">S</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">SnapMark</span>
        <button onClick={() => setMode('capture')} className="ml-auto text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">← New</button>
      </div>

      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-[var(--border)] overflow-x-auto bg-[var(--bg-secondary)]">
        {tools.map((t) => (
          <button key={t.id} onClick={() => setTool(t.id)} title={t.label}
            className={`h-7 w-7 flex items-center justify-center rounded-md text-sm transition-colors flex-shrink-0 ${tool === t.id ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'}`}>
            {t.icon}
          </button>
        ))}
        <div className="h-5 w-px bg-[var(--border)] mx-0.5" />
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
          className="h-7 w-7 rounded cursor-pointer border border-[var(--border)] p-0.5 flex-shrink-0" title="Color" />
        <select value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="h-7 w-14 text-xs bg-[var(--bg-primary)] border border-[var(--border)] rounded px-1 flex-shrink-0">
          {[1, 2, 3, 5, 8].map((w) => <option key={w} value={w}>{w}px</option>)}
        </select>
        <div className="h-5 w-px bg-[var(--border)] mx-0.5" />
        <button onClick={handleUndo} className="h-7 px-2 text-xs rounded-md hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] flex-shrink-0" title="Undo">↩ Undo</button>
        <button onClick={() => { setAnnotations([]); setUndoStack([]) }} className="h-7 px-2 text-xs rounded-md hover:bg-[var(--bg-tertiary)] text-red-500 flex-shrink-0" title="Clear all">✕</button>
      </div>

      <div className="flex-1 overflow-auto bg-[var(--bg-secondary)] p-2 min-h-64">
        {screenshot && (
          <canvas ref={canvasRef} className="max-w-full cursor-crosshair shadow-sm block"
            onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp} />
        )}
      </div>

      <div className="flex gap-1.5 p-2 border-t border-[var(--border)]">
        <button onClick={() => download('png')} className="flex-1 h-7 text-xs rounded-lg bg-[var(--accent)] text-white hover:opacity-90">↓ PNG</button>
        <button onClick={() => download('jpg')} className="flex-1 h-7 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-primary)]">↓ JPG</button>
        <button onClick={copyImage} className="flex-1 h-7 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-primary)]">Copy</button>
      </div>
    </div>
  )
}

function startRegionSelectInPage() {
  if ((window as any).__snapmarkActive) return
  ;(window as any).__snapmarkActive = true

  const overlay = document.createElement('div')
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;cursor:crosshair;background:rgba(0,0,0,0.3);'
  const selection = document.createElement('div')
  selection.style.cssText = 'position:fixed;border:2px solid #F97316;background:rgba(249,115,22,0.1);display:none;z-index:2147483648;pointer-events:none;'
  document.body.appendChild(overlay)
  document.body.appendChild(selection)

  let startX = 0, startY = 0

  overlay.addEventListener('mousedown', (e) => {
    startX = e.clientX; startY = e.clientY
    selection.style.left = startX + 'px'; selection.style.top = startY + 'px'
    selection.style.width = '0'; selection.style.height = '0'
    selection.style.display = 'block'
  })

  overlay.addEventListener('mousemove', (e) => {
    selection.style.left = Math.min(startX, e.clientX) + 'px'
    selection.style.top = Math.min(startY, e.clientY) + 'px'
    selection.style.width = Math.abs(e.clientX - startX) + 'px'
    selection.style.height = Math.abs(e.clientY - startY) + 'px'
  })

  overlay.addEventListener('mouseup', (e) => {
    overlay.remove(); selection.remove()
    ;(window as any).__snapmarkActive = false
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { overlay.remove(); selection.remove(); ;(window as any).__snapmarkActive = false }
  }, { once: true })
}
