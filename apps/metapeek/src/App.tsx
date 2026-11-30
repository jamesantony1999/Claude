import React, { useState, useCallback } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, Badge, EmptyState, SearchInput, LoadingState } from '@bu/ui'
import { copyToClipboard } from '@bu/utils'
import type { PageMetadata } from './metadata'

type Tab = 'overview' | 'social' | 'structure' | 'issues'

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? '#10B981' : score >= 50 ? '#F59E0B' : '#EF4444'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-[var(--bg-secondary)] rounded-full h-2">
        <div className="h-2 rounded-full transition-all" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="text-xs font-semibold w-8 text-right" style={{ color }}>{score}</span>
    </div>
  )
}

function Row({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  const { show } = useToast()
  return (
    <div className="flex items-start gap-2 py-1.5 border-b border-[var(--border)] last:border-0">
      <span className="text-xs text-[var(--text-tertiary)] w-28 shrink-0 pt-0.5">{label}</span>
      <span className="text-xs text-[var(--text-primary)] flex-1 break-all">{value || <span className="text-[var(--text-tertiary)] italic">—</span>}</span>
      {copy && value && (
        <button onClick={() => copyToClipboard(value).then(() => show('Copied!', 'success'))} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] text-xs shrink-0">📋</button>
      )}
    </div>
  )
}

function AppInner() {
  const { show } = useToast()
  const [meta, setMeta] = useState<PageMetadata | null>(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<Tab>('overview')

  const inspect = useCallback(async () => {
    setLoading(true)
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!activeTab.id) { show('No active tab', 'error'); setLoading(false); return }

      const results = await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        func: () => {
          const getMeta = (n: string) => (document.querySelector(`meta[name="${n}"]`) as HTMLMetaElement | null)?.content ?? ''
          const getOg = (p: string) => (document.querySelector(`meta[property="og:${p}"]`) as HTMLMetaElement | null)?.content ?? ''
          const getTw = (n: string) => (document.querySelector(`meta[name="twitter:${n}"]`) as HTMLMetaElement | null)?.content ?? ''
          const canonical = (document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null)?.href ?? ''
          const charset = (document.querySelector('meta[charset]') as HTMLMetaElement | null)?.getAttribute('charset') ?? ''
          const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).slice(0, 20).map((el) => ({ level: parseInt(el.tagName.slice(1)), text: (el.textContent ?? '').trim().slice(0, 80) }))
          const schemaTypes: string[] = []
          document.querySelectorAll('script[type="application/ld+json"]').forEach((el) => { try { const d = JSON.parse(el.textContent ?? '{}'); (Array.isArray(d) ? d : [d]).forEach((x) => x['@type'] && schemaTypes.push(x['@type'])) } catch {} })
          const hreflang = Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]')).map((el) => ({ lang: el.getAttribute('hreflang') ?? '', href: (el as HTMLLinkElement).href }))
          const bodyText = document.body?.innerText ?? ''; const wordCount = bodyText.split(/\s+/).filter((w) => w.length > 0).length
          const title = document.title ?? ''; const description = getMeta('description')
          const issues: string[] = []
          if (!title) issues.push('Missing page title')
          else if (title.length > 60) issues.push(`Title too long (${title.length} chars, recommended ≤60)`)
          else if (title.length < 10) issues.push(`Title too short (${title.length} chars, recommended ≥10)`)
          if (!description) issues.push('Missing meta description')
          else if (description.length > 160) issues.push(`Description too long (${description.length} chars, ≤160)`)
          else if (description.length < 50) issues.push(`Description too short (${description.length} chars, ≥50)`)
          if (!canonical) issues.push('No canonical URL')
          if (!getOg('title')) issues.push('Missing og:title')
          if (!getOg('description')) issues.push('Missing og:description')
          if (!getOg('image')) issues.push('Missing og:image')
          const h1s = headings.filter((h) => h.level === 1)
          if (h1s.length === 0) issues.push('No H1 heading found')
          else if (h1s.length > 1) issues.push(`Multiple H1 headings (${h1s.length})`)
          return { title, description, canonical, robots: getMeta('robots'), viewport: getMeta('viewport'), charset, lang: document.documentElement.lang ?? '', ogTitle: getOg('title'), ogDescription: getOg('description'), ogImage: getOg('image'), ogUrl: getOg('url'), ogType: getOg('type'), ogSiteName: getOg('site_name'), twitterCard: getTw('card'), twitterTitle: getTw('title'), twitterDescription: getTw('description'), twitterImage: getTw('image'), twitterSite: getTw('site'), keywords: getMeta('keywords'), author: getMeta('author'), themeColor: getMeta('theme-color'), headings, imageCount: document.images.length, linkCount: document.links.length, wordCount, schemaTypes, hreflang, issues }
        },
      })
      setMeta(results[0].result as PageMetadata)
    } catch (e) {
      show('Cannot inspect this page', 'error')
    }
    setLoading(false)
  }, [show])

  const seoScore = meta ? Math.max(0, 100 - meta.issues.length * 12) : 0

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 460 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>M</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">MetaPeek</span>
        <Button size="sm" onClick={inspect} loading={loading} className="ml-auto">Inspect Page</Button>
      </div>

      {!meta && !loading && (
        <EmptyState icon="🔍" title="SEO Metadata Inspector" description="Click Inspect Page to analyze the current tab's metadata, social tags, and SEO issues." action={<Button onClick={inspect}>Inspect Page</Button>} />
      )}
      {loading && <LoadingState message="Inspecting page..." />}

      {meta && (
        <>
          <div className="px-3 py-2 border-b border-[var(--border)]">
            <p className="text-xs font-medium text-[var(--text-primary)] truncate mb-1">{meta.title || '(no title)'}</p>
            <ScoreBar score={seoScore} />
            <p className="text-xs text-[var(--text-tertiary)] mt-1">SEO score · {meta.issues.length} issue{meta.issues.length !== 1 ? 's' : ''}</p>
          </div>

          <div className="flex border-b border-[var(--border)]">
            {(['overview', 'social', 'structure', 'issues'] as Tab[]).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 py-2 text-xs font-medium border-b-2 transition-colors capitalize ${tab === t ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)]'}`}>
                {t === 'issues' ? `Issues (${meta.issues.length})` : t}
              </button>
            ))}
          </div>

          <div className="p-3 overflow-y-auto" style={{ maxHeight: 320 }}>
            {tab === 'overview' && (
              <div>
                <Row label="Title" value={meta.title} copy />
                <Row label="Description" value={meta.description} copy />
                <Row label="Canonical" value={meta.canonical} copy />
                <Row label="Robots" value={meta.robots} />
                <Row label="Viewport" value={meta.viewport} />
                <Row label="Charset" value={meta.charset} />
                <Row label="Language" value={meta.lang} />
                <Row label="Keywords" value={meta.keywords} />
                <Row label="Author" value={meta.author} />
                <Row label="Theme Color" value={meta.themeColor} />
              </div>
            )}
            {tab === 'social' && (
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Open Graph</p>
                <Row label="og:title" value={meta.ogTitle} copy />
                <Row label="og:description" value={meta.ogDescription} copy />
                <Row label="og:image" value={meta.ogImage} copy />
                <Row label="og:url" value={meta.ogUrl} />
                <Row label="og:type" value={meta.ogType} />
                <Row label="og:site_name" value={meta.ogSiteName} />
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1 mt-3">Twitter</p>
                <Row label="twitter:card" value={meta.twitterCard} />
                <Row label="twitter:title" value={meta.twitterTitle} copy />
                <Row label="twitter:description" value={meta.twitterDescription} />
                <Row label="twitter:image" value={meta.twitterImage} />
                <Row label="twitter:site" value={meta.twitterSite} />
              </div>
            )}
            {tab === 'structure' && (
              <div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {[['Images', meta.imageCount], ['Links', meta.linkCount], ['Words', meta.wordCount]].map(([l, v]) => (
                    <div key={l as string} className="p-2 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)] text-center">
                      <div className="text-sm font-bold text-[var(--accent)]">{String(v)}</div>
                      <div className="text-xs text-[var(--text-tertiary)]">{l}</div>
                    </div>
                  ))}
                </div>
                {meta.schemaTypes.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Schema.org Types</p>
                    <div className="flex flex-wrap gap-1">{meta.schemaTypes.map((t, i) => <Badge key={i} variant="default">{t}</Badge>)}</div>
                  </div>
                )}
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Headings</p>
                {meta.headings.length === 0 ? <p className="text-xs text-[var(--text-tertiary)] italic">No headings found</p> : meta.headings.map((h, i) => (
                  <div key={i} className="flex items-start gap-1 text-xs py-0.5" style={{ paddingLeft: `${(h.level - 1) * 12}px` }}>
                    <Badge variant="default">H{h.level}</Badge>
                    <span className="text-[var(--text-primary)] truncate">{h.text}</span>
                  </div>
                ))}
              </div>
            )}
            {tab === 'issues' && (
              <div>
                {meta.issues.length === 0 ? (
                  <EmptyState icon="✅" title="No issues found" description="All SEO metadata looks good!" />
                ) : meta.issues.map((issue, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 mb-1 bg-[var(--bg-secondary)] border border-amber-200 dark:border-amber-800 rounded-lg">
                    <span className="text-amber-500 mt-0.5">⚠</span>
                    <span className="text-xs text-[var(--text-primary)]">{issue}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default function App() { return <ToastProvider><AppInner /></ToastProvider> }
