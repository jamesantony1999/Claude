import React, { useState, useCallback, useMemo } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, Badge, EmptyState, SearchInput, LoadingState, Toggle } from '@bu/ui'
import { copyToClipboard } from '@bu/utils'
import type { InspectResult, ImageInfo } from './inspector'
import { formatDimensions, getFilename } from './inspector'

type SortBy = 'order' | 'size' | 'name'

function AppInner() {
  const { show } = useToast()
  const [result, setResult] = useState<InspectResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortBy>('order')
  const [showMissingAlt, setShowMissingAlt] = useState(false)
  const [selected, setSelected] = useState<ImageInfo | null>(null)

  const inspect = useCallback(async () => {
    setLoading(true)
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!activeTab.id) { show('No active tab', 'error'); setLoading(false); return }

      const results = await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: () => {
          const imgs = Array.from(document.images)
          const images = imgs.map((img) => {
            const src = img.currentSrc || img.src || img.getAttribute('src') || ''
            const fileExt = src.split('?')[0].split('.').pop()?.toLowerCase() ?? ''
            const isLazy = img.loading === 'lazy' || img.getAttribute('data-lazy') !== null || img.getAttribute('data-src') !== null
            const hasAlt = img.hasAttribute('alt')
            return { src, alt: img.alt, title: img.title, width: img.width, height: img.height, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight, displayWidth: img.offsetWidth, displayHeight: img.offsetHeight, loading: img.loading || 'eager', decoding: img.decoding || 'auto', fetchPriority: img.getAttribute('fetchpriority') ?? '', isLazy, hasAlt, isDecorative: img.alt === '' && hasAlt, srcset: img.srcset || '', sizes: img.sizes || '', fileExt, estimatedBytes: null }
          })
          const missingAltCount = images.filter((i) => !i.hasAlt).length
          const lazyCount = images.filter((i) => i.isLazy).length
          const issues: string[] = []
          if (missingAltCount > 0) issues.push(`${missingAltCount} image${missingAltCount > 1 ? 's' : ''} missing alt attribute`)
          const oversized = images.filter((i) => i.naturalWidth > 0 && i.displayWidth > 0 && i.naturalWidth > i.displayWidth * 2)
          if (oversized.length > 0) issues.push(`${oversized.length} image${oversized.length > 1 ? 's' : ''} appear oversized`)
          return { images, totalCount: images.length, missingAltCount, lazyCount, issues }
        },
      })
      setResult(results[0].result as InspectResult)
    } catch { show('Cannot inspect this page', 'error') }
    setLoading(false)
  }, [show])

  const filtered = useMemo(() => {
    if (!result) return []
    let imgs = result.images
    if (search) { const q = search.toLowerCase(); imgs = imgs.filter((i) => i.src.toLowerCase().includes(q) || i.alt.toLowerCase().includes(q)) }
    if (showMissingAlt) imgs = imgs.filter((i) => !i.hasAlt)
    if (sortBy === 'size') imgs = [...imgs].sort((a, b) => (b.naturalWidth * b.naturalHeight) - (a.naturalWidth * a.naturalHeight))
    if (sortBy === 'name') imgs = [...imgs].sort((a, b) => getFilename(a.src).localeCompare(getFilename(b.src)))
    return imgs
  }, [result, search, showMissingAlt, sortBy])

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 420, minHeight: 460 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>I</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">ImageInspect</span>
        <Button size="sm" onClick={inspect} loading={loading} className="ml-auto">Inspect</Button>
      </div>

      {!result && !loading && (
        <EmptyState icon="🖼️" title="Image Asset Inspector" description="Inspect all images on the current page — dimensions, alt text, lazy loading, and optimization issues." action={<Button onClick={inspect}>Inspect Page</Button>} />
      )}
      {loading && <LoadingState message="Inspecting images..." />}

      {result && !selected && (
        <>
          <div className="grid grid-cols-4 gap-1 p-2 border-b border-[var(--border)]">
            {[['Total', result.totalCount], ['Missing Alt', result.missingAltCount], ['Lazy', result.lazyCount], ['Issues', result.issues.length]].map(([l, v]) => (
              <div key={l as string} className="p-1.5 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)] text-center">
                <div className="text-sm font-bold" style={{ color: (l === 'Missing Alt' || l === 'Issues') && (v as number) > 0 ? '#EF4444' : 'var(--accent)' }}>{String(v)}</div>
                <div className="text-xs text-[var(--text-tertiary)]">{l}</div>
              </div>
            ))}
          </div>

          {result.issues.length > 0 && (
            <div className="px-2 py-1 border-b border-[var(--border)] space-y-0.5">
              {result.issues.map((issue, i) => (
                <div key={i} className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400"><span>⚠</span>{issue}</div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 p-2 border-b border-[var(--border)]">
            <SearchInput value={search} onChange={setSearch} placeholder="Filter by src or alt..." />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)} className="text-xs h-8 px-2 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]">
              <option value="order">Order</option>
              <option value="size">Size</option>
              <option value="name">Name</option>
            </select>
            <label className="flex items-center gap-1 cursor-pointer">
              <Toggle checked={showMissingAlt} onChange={setShowMissingAlt} />
              <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">No alt</span>
            </label>
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: 320 }}>
            {filtered.length === 0 ? (
              <EmptyState icon="🖼️" title="No images found" description="No images match your filter." />
            ) : filtered.map((img, i) => (
              <div key={i} onClick={() => setSelected(img)} className="flex items-center gap-2 p-2 border-b border-[var(--border)] hover:bg-[var(--bg-secondary)] cursor-pointer">
                <div className="w-10 h-10 shrink-0 bg-[var(--bg-secondary)] rounded border border-[var(--border)] flex items-center justify-center overflow-hidden">
                  {img.src ? <img src={img.src} alt="" className="max-w-full max-h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} /> : <span className="text-lg">🖼️</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{getFilename(img.src) || '(no src)'}</p>
                  <p className="text-xs text-[var(--text-tertiary)]">{formatDimensions(img.naturalWidth, img.naturalHeight)}</p>
                  <div className="flex gap-1 mt-0.5 flex-wrap">
                    {!img.hasAlt && <Badge variant="error">no alt</Badge>}
                    {img.isLazy && <Badge variant="default">lazy</Badge>}
                    {img.srcset && <Badge variant="success">srcset</Badge>}
                    {img.naturalWidth > img.displayWidth * 2 && img.naturalWidth > 0 && <Badge variant="warning">oversized</Badge>}
                  </div>
                </div>
                <span className="text-xs text-[var(--text-tertiary)]">›</span>
              </div>
            ))}
          </div>
        </>
      )}

      {result && selected && (
        <div className="p-3 overflow-y-auto" style={{ maxHeight: 440 }}>
          <button onClick={() => setSelected(null)} className="text-xs text-[var(--accent)] mb-2 flex items-center gap-1">‹ Back to list</button>
          <div className="w-full h-32 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)] flex items-center justify-center mb-3 overflow-hidden">
            {selected.src ? <img src={selected.src} alt={selected.alt} className="max-w-full max-h-full object-contain" /> : <span className="text-3xl">🖼️</span>}
          </div>
          {[
            ['File', getFilename(selected.src)],
            ['Natural size', formatDimensions(selected.naturalWidth, selected.naturalHeight)],
            ['Display size', formatDimensions(selected.displayWidth, selected.displayHeight)],
            ['Alt text', selected.hasAlt ? (selected.alt || '(empty — decorative)') : '⚠ Missing alt attribute'],
            ['Loading', selected.loading],
            ['Decoding', selected.decoding],
            ['Fetch priority', selected.fetchPriority],
            ['srcset', selected.srcset ? `${selected.srcset.split(',').length} sources` : 'None'],
            ['sizes', selected.sizes || 'None'],
          ].map(([l, v]) => (
            <div key={l as string} className="flex items-start gap-2 py-1.5 border-b border-[var(--border)] last:border-0">
              <span className="text-xs text-[var(--text-tertiary)] w-28 shrink-0">{l}</span>
              <span className="text-xs text-[var(--text-primary)] flex-1 break-all">{v}</span>
            </div>
          ))}
          <div className="flex gap-2 mt-3">
            <Button size="sm" variant="secondary" onClick={() => copyToClipboard(selected.src).then(() => show('URL copied!', 'success'))}>Copy URL</Button>
            {selected.alt && <Button size="sm" variant="secondary" onClick={() => copyToClipboard(selected.alt).then(() => show('Alt copied!', 'success'))}>Copy Alt</Button>}
          </div>
        </div>
      )}
    </div>
  )
}

export default function App() { return <ToastProvider><AppInner /></ToastProvider> }
