import React, { useState } from 'react'
import { useToast } from '@bu/hooks'
import { Button, Badge, EmptyState, SearchInput, LoadingState, Toggle } from '@bu/ui'

interface ImageInfo {
  src: string
  alt: string
  hasAlt: boolean
  naturalWidth: number
  naturalHeight: number
  displayWidth: number
  displayHeight: number
  loading: string
  fileSize?: number
  format: string
  srcset: string
  order: number
  issues: string[]
}

interface InspectResult {
  url: string
  images: ImageInfo[]
  timestamp: number
}

function inspect(): InspectResult {
  const imgs = Array.from(document.images)
  const images: ImageInfo[] = imgs.map((img, i) => {
    const issues: string[] = []
    if (!img.alt) issues.push('Missing alt text')
    if (img.naturalWidth > 0 && img.width > 0 && img.naturalWidth < img.width * 0.8) issues.push('Image scaled up — may be blurry')
    if (img.naturalWidth > img.width * 3) issues.push('Over-served — image larger than needed')
    return {
      src: img.src,
      alt: img.alt,
      hasAlt: img.hasAttribute('alt') && img.alt !== '',
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      displayWidth: img.width,
      displayHeight: img.height,
      loading: img.loading || 'eager',
      format: img.src.split('.').pop()?.split('?')[0]?.toUpperCase().slice(0, 4) || '?',
      srcset: img.srcset,
      order: i,
      issues,
    }
  })
  return { url: location.href, images, timestamp: Date.now() }
}

function fmt(n: number) { return n.toLocaleString() }

export default function App() {
  const { show } = useToast()
  const [result, setResult] = useState<InspectResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<'order' | 'size' | 'name'>('order')
  const [showMissingAlt, setShowMissingAlt] = useState(false)
  const [selected, setSelected] = useState<ImageInfo | null>(null)

  async function runInspect() {
    setLoading(true)
    setSelected(null)
    try {
      const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!currentTab?.id) { show('No active tab', 'error'); setLoading(false); return }
      const [{ result: data }] = await chrome.scripting.executeScript({ target: { tabId: currentTab.id }, func: inspect })
      setResult(data as InspectResult)
    } catch {
      show('Could not inspect this page', 'error')
    } finally {
      setLoading(false)
    }
  }

  const images = result?.images ?? []
  const totalIssues = images.reduce((s, i) => s + i.issues.length, 0)
  const missingAlt = images.filter((i) => !i.hasAlt).length
  const lazyLoaded = images.filter((i) => i.loading === 'lazy').length

  let filtered = images.filter((img) => {
    if (showMissingAlt && img.hasAlt) return false
    if (search) {
      const q = search.toLowerCase()
      return img.src.toLowerCase().includes(q) || img.alt.toLowerCase().includes(q) || img.format.toLowerCase().includes(q)
    }
    return true
  })

  if (sortBy === 'size') filtered = [...filtered].sort((a, b) => b.naturalWidth * b.naturalHeight - a.naturalWidth * a.naturalHeight)
  else if (sortBy === 'name') filtered = [...filtered].sort((a, b) => a.src.localeCompare(b.src))

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 420, minHeight: 460 }}>
      {/* Gradient header */}
      <div style={{ background: 'linear-gradient(135deg, #B45309 0%, #D97706 100%)' }} className="px-4 pt-4 pb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl shadow-sm">🖼</div>
            <div>
              <h1 className="text-white font-bold text-base leading-tight">ImageInspect</h1>
              <p className="text-amber-200 text-xs">Image audit & analysis</p>
            </div>
          </div>
          <button onClick={runInspect} disabled={loading}
            className="h-8 px-3 text-xs font-medium rounded-xl bg-white/20 text-white hover:bg-white/30 disabled:opacity-50 transition-colors">
            {loading ? '…' : result ? '↻ Re-scan' : '▶ Scan Page'}
          </button>
        </div>
        {result && (
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { label: 'Total', value: images.length, color: 'white' },
              { label: 'No Alt', value: missingAlt, color: missingAlt > 0 ? '#FCA5A5' : '#86EFAC' },
              { label: 'Lazy', value: lazyLoaded, color: '#FDE68A' },
              { label: 'Issues', value: totalIssues, color: totalIssues > 0 ? '#FCA5A5' : '#86EFAC' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/15 rounded-xl p-2 text-center">
                <p className="text-sm font-bold" style={{ color: stat.color }}>{stat.value}</p>
                <p className="text-amber-200 text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {!result && !loading ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <div className="text-5xl mb-3 opacity-30">🖼</div>
            <p className="text-sm font-medium text-[var(--text-secondary)]">Click "Scan Page" to inspect all images</p>
          </div>
        </div>
      ) : loading ? (
        <div className="flex-1 flex items-center justify-center"><LoadingState message="Scanning images…" /></div>
      ) : selected ? (
        <div className="flex-1 overflow-y-auto p-3">
          <button onClick={() => setSelected(null)} className="flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-amber-600 mb-3 transition-colors">
            ← Back to list
          </button>
          {selected.src && (
            <img src={selected.src} alt={selected.alt} className="w-full max-h-40 object-contain rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] mb-3" />
          )}
          <div className="bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)] p-3 space-y-2">
            {[
              ['Alt text', selected.alt || <span className="text-red-400 italic">Missing</span>],
              ['Natural size', `${fmt(selected.naturalWidth)} × ${fmt(selected.naturalHeight)} px`],
              ['Display size', `${fmt(selected.displayWidth)} × ${fmt(selected.displayHeight)} px`],
              ['Lazy loading', selected.loading],
              ['Format', selected.format],
              ['srcset', selected.srcset || 'None'],
            ].map(([label, value], i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <span className="text-[var(--text-secondary)] w-24 flex-shrink-0">{label}</span>
                <span className="text-[var(--text-primary)] flex-1 break-all">{value}</span>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <p className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 truncate">{selected.src}</p>
            <div className="flex gap-2">
              <button onClick={() => navigator.clipboard.writeText(selected.src).then(() => show('URL copied!', 'success'))}
                className="flex-1 h-8 text-xs font-medium rounded-xl border border-[var(--border)] text-[var(--text-primary)] hover:border-amber-400 transition-colors">Copy URL</button>
              <a href={selected.src} target="_blank" rel="noreferrer"
                className="flex-1 h-8 text-xs font-medium rounded-xl bg-amber-500 text-white hover:bg-amber-600 transition-colors flex items-center justify-center">Open</a>
            </div>
          </div>
          {selected.issues.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {selected.issues.map((issue, i) => (
                <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400">
                  <span>⚠</span> {issue}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Filter bar */}
          <div className="px-3 pt-2 pb-2 space-y-2 border-b border-[var(--border)]">
            <SearchInput value={search} onChange={setSearch} placeholder="Filter by src, alt, format…" />
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {(['order', 'size', 'name'] as const).map((s) => (
                  <button key={s} onClick={() => setSortBy(s)}
                    className={`h-6 px-2 text-xs rounded-lg capitalize transition-colors ${sortBy === s ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 font-medium' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'}`}>
                    {s}
                  </button>
                ))}
              </div>
              <Toggle checked={showMissingAlt} onChange={setShowMissingAlt} label="Missing alt only" labelClassName="text-xs text-[var(--text-secondary)]" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filtered.length === 0 ? (
              <EmptyState title="No images match" description="Try adjusting your filters." />
            ) : (
              filtered.map((img, i) => (
                <button key={i} onClick={() => setSelected(img)}
                  className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-amber-300 transition-colors text-left">
                  {img.src ? (
                    <img src={img.src} alt="" className="h-11 w-14 object-cover rounded-lg flex-shrink-0 border border-[var(--border)] bg-[var(--bg-primary)]" />
                  ) : (
                    <div className="h-11 w-14 flex items-center justify-center rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] flex-shrink-0 text-lg">🖼</div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">{img.alt || <span className="text-red-400 italic">No alt text</span>}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">{img.src.split('/').pop()?.slice(0, 40)}</p>
                    <div className="flex gap-1 mt-1">
                      <span className="text-[10px] bg-[var(--bg-primary)] border border-[var(--border)] rounded px-1 text-[var(--text-secondary)]">{img.format}</span>
                      <span className="text-[10px] text-[var(--text-tertiary)]">{fmt(img.naturalWidth)}×{fmt(img.naturalHeight)}</span>
                      {img.loading === 'lazy' && <span className="text-[10px] bg-blue-50 text-blue-500 dark:bg-blue-900/30 rounded px-1">lazy</span>}
                      {img.issues.length > 0 && <span className="text-[10px] bg-red-50 text-red-500 dark:bg-red-900/30 rounded px-1">⚠ {img.issues.length}</span>}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
