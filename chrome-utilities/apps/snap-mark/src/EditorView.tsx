import React, { useState, useRef, useEffect } from 'react'
import { useToast } from '@chrome-utils/ui'

type Tool = 'arrow' | 'rect' | 'circle' | 'line' | 'pen' | 'highlight' | 'blur'

interface Point { x: number; y: number }

interface Annotation {
  id: string
  tool: Tool
  color: string
  strokeWidth: number
  opacity: number
  points: Point[]
}

export default function EditorView({ screenshot, onBack, backLabel }: { screenshot: string; onBack?: () => void; backLabel?: string }) {
  const { show } = useToast()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tool, setTool] = useState<Tool>('rect')
  const [color, setColor] = useState('#F97316')
  const [strokeWidth, setStrokeWidth] = useState(2)
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [undoStack, setUndoStack] = useState<Annotation[][]>([])
  const [drawing, setDrawing] = useState(false)
  const [currentAnn, setCurrentAnn] = useState<Annotation | null>(null)

  useEffect(() => {
    if (!canvasRef.current) return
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

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 480, minHeight: 500 }}>
      <div className="flex items-center gap-2 px-4 py-2 border-b border-[var(--border)]">
        <div className="h-6 w-6 rounded bg-[var(--accent)] flex items-center justify-center text-white text-xs font-bold">S</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">SnapMark</span>
        {onBack && (
          <button onClick={onBack} className="ml-auto text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            {backLabel ?? '← New'}
          </button>
        )}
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
        <canvas ref={canvasRef} className="max-w-full cursor-crosshair shadow-sm block"
          onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp} />
      </div>

      <div className="flex gap-1.5 p-2 border-t border-[var(--border)]">
        <button onClick={() => download('png')} className="flex-1 h-7 text-xs rounded-lg bg-[var(--accent)] text-white hover:opacity-90">↓ PNG</button>
        <button onClick={() => download('jpg')} className="flex-1 h-7 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-primary)]">↓ JPG</button>
        <button onClick={copyImage} className="flex-1 h-7 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-primary)]">Copy</button>
      </div>
    </div>
  )
}
