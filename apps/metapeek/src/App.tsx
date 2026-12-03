import React, { useState, useEffect } from 'react'
import { useToast } from '@bu/hooks'
import { Button, Badge, EmptyState, SearchInput, LoadingState } from '@bu/ui'

interface MetaData {
  url: string
  title: string
  description: string
  keywords: string
  canonical: string
  robots: string
  author: string
  viewport: string
  charset: string
  lang: string
  og: { title: string; description: string; image: string; url: string; type: string; siteName: string }
  twitter: { card: string; title: string; description: string; image: string; site: string }
  images: { src: string; alt: string; width: number; height: number }[]
  links: { href: string; text: string }[]
  headings: { level: number; text: string }[]
  schemaTypes: string[]
  wordCount: number
  issues: string[]
  score: number
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444'
  const label = score >= 80 ? 'Good' : score >= 60 ? 'Fair' : 'Needs Work'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-bold text-white">{score}/100</span>
      <span className="text-xs" style={{ color }}>{label}</span>
    </div>
  )
}

function Row({ label, value, copy = false }: { label: string; value?: string | null; copy?: boolean }) {
  const { show } = useToast()
  if (!value) return (
    <div className="flex items-start gap-2 py-1.5 border-b border-[var(--border)] last:border-0">
      <span className="text-xs text-[var(--text-secondary)] w-28 flex-shrink-0 pt-0.5">{label}</span>
      <span className="text-xs text-[var(--text-tertiary)] italic">Not set</span>
    </div>
  )
  return (
    <div className="flex items-start gap-2 py-1.5 border-b border-[var(--border)] last:border-0 group">
      <span className="text-xs text-[var(--text-secondary)] w-28 flex-shrink-0 pt-0.5">{label}</span>
      <span className="text-xs text-[var(--text-primary)] flex-1 break-all leading-relaxed">{value}</span>
      {copy && (
        <button onClick={() => navigator.clipboard.writeText(value).then(() => show('Copied!', 'success'))}
          className="opacity-0 group-hover:opacity-100 text-xs text-[var(--text-tertiary)] hover:text-blue-500 transition-all flex-shrink-0">⎘</button>
      )}
    </div>
  )
}

function inspect(): MetaData {
  const getMeta = (name: string) => document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || document.querySelector(`meta[property="${name}"]`)?.getAttribute('content') || ''
  const og = { title: getMeta('og:title'), description: getMeta('og:description'), image: getMeta('og:image'), url: getMeta('og:url'), type: getMeta('og:type'), siteName: getMeta('og:site_name') }
  const twitter = { card: getMeta('twitter:card'), title: getMeta('twitter:title'), description: getMeta('twitter:description'), image: getMeta('twitter:image'), site: getMeta('twitter:site') }
  const images = Array.from(document.images).slice(0, 20).map((img) => ({ src: img.src, alt: img.alt, width: img.naturalWidth, height: img.naturalHeight }))
  const links = Array.from(document.querySelectorAll('a[href]')).slice(0, 50).map((a) => ({ href: (a as HTMLAnchorElement).href, text: a.textContent?.trim().slice(0, 60) || '' }))
  const headings = Array.from(document.querySelectorAll('h1,h2,h3')).map((h) => ({ level: parseInt(h.tagName[1], 10), text: h.textContent?.trim().slice(0, 80) || '' }))
  const schemaTypes = Array.from(document.querySelectorAll('[type="application/ld+json"]')).flatMap((s) => { try { const d = JSON.parse(s.textContent || '{}'); return [d['@type']].filter(Boolean) } catch { return [] } })
  const wordCount = document.body.innerText.split(/\s+/).filter(Boolean).length

  const issues: string[] = []
  const title = document.title
  const desc = getMeta('description')
  if (!title) issues.push('Missing page title')
  else if (title.length < 30) issues.push(`Title too short (${title.length} chars; aim 50-60)`)
  else if (title.length > 60) issues.push(`Title too long (${title.length} chars; aim 50-60)`)
  if (!desc) issues.push('Missing meta description')
  else if (desc.length < 120) issues.push(`Description too short (${desc.length} chars; aim 150-160)`)
  else if (desc.length > 160) issues.push(`Description too long (${desc.length} chars; aim 150-160)`)
  if (!og.image) issues.push('Missing og:image (social share image)')
  if (!og.title) issues.push('Missing og:title')
  if (images.some((i) => !i.alt)) issues.push(`${images.filter((i) => !i.alt).length} images missing alt text`)
  if (headings.filter((h) => h.level === 1).length !== 1) issues.push('Page should have exactly one H1')
  if (wordCount < 300) issues.push('Low word count — may impact SEO')

  const score = Math.max(0, 100 - issues.length * 12)

  return { url: location.href, title, description: desc, keywords: getMeta('keywords'), canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '', robots: getMeta('robots'), author: getMeta('author'), viewport: getMeta('viewport'), charset: document.characterSet || '', lang: document.documentElement.lang || '', og, twitter, images, links, headings, schemaTypes, wordCount, issues, score }
}

export default function App() {
  const { show } = useToast()
  const [data, setData] = useState<MetaData | null>(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'overview' | 'social' | 'structure' | 'issues'>('overview')

  async function runInspect() {
    setLoading(true)
    try {
      const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!currentTab?.id) { show('No active tab', 'error'); setLoading(false); return }
      const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: currentTab.id }, func: inspect })
      setData(result as MetaData)
    } catch {
      show('Could not inspect this page', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (typeof chrome !== 'undefined' && chrome.tabs) runInspect() }, [])

  const TABS = [
    { id: 'overview', label: 'Overview', icon: '📋' },
    { id: 'social', label: 'Social', icon: '📣' },
    { id: 'structure', label: 'Structure', icon: '🏗' },
    { id: 'issues', label: 'Issues', icon: '⚠', badge: data?.issues.length },
  ] as const

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 460 }}>
      {/* Gradient header */}
      <div style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)' }} className="px-4 pt-4 pb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center text-xl shadow-sm">🔍</div>
            <div>
              <h1 className="text-white font-bold text-base leading-tight">MetaPeek</h1>
              <p className="text-slate-400 text-xs">SEO & meta inspector</p>
            </div>
          </div>
          <button onClick={runInspect} disabled={loading}
            className="h-8 px-3 text-xs font-medium rounded-xl bg-white/15 text-white hover:bg-white/25 disabled:opacity-50 transition-colors">
            {loading ? '…' : '↻ Refresh'}
          </button>
        </div>
        {data && <ScoreBar score={data.score} />}
        <div className="flex gap-1 mt-3">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs flex-shrink-0 transition-all ${tab === t.id ? 'bg-white text-slate-800 font-semibold shadow-sm' : 'bg-white/15 text-white hover:bg-white/25'}`}>
              <span>{t.icon}</span>
              <span className="hidden sm:inline">{t.label}</span>
              {t.badge ? <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">{t.badge}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center"><LoadingState message="Inspecting page…" /></div>
      ) : !data ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <EmptyState title="No data" description="Click Refresh to inspect the current page." />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3">
          {tab === 'overview' && (
            <div className="space-y-3">
              <div className="bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)] p-3 space-y-0">
                <Row label="Title" value={data.title} copy />
                <Row label="Description" value={data.description} copy />
                <Row label="Keywords" value={data.keywords} />
                <Row label="Canonical" value={data.canonical} copy />
                <Row label="Robots" value={data.robots} />
                <Row label="Author" value={data.author} />
                <Row label="Language" value={data.lang} />
                <Row label="Charset" value={data.charset} />
                <Row label="Viewport" value={data.viewport} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-2.5 text-center">
                  <p className="text-lg font-bold text-[var(--text-primary)]">{data.wordCount.toLocaleString()}</p>
                  <p className="text-xs text-[var(--text-secondary)]">Words</p>
                </div>
                <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-2.5 text-center">
                  <p className="text-lg font-bold text-[var(--text-primary)]">{data.images.length}</p>
                  <p className="text-xs text-[var(--text-secondary)]">Images</p>
                </div>
                <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-2.5 text-center">
                  <p className="text-lg font-bold text-[var(--text-primary)]">{data.links.length}</p>
                  <p className="text-xs text-[var(--text-secondary)]">Links</p>
                </div>
              </div>
            </div>
          )}

          {tab === 'social' && (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-2">Open Graph (Facebook, LinkedIn)</p>
                <div className="bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)] p-3 space-y-0">
                  <Row label="og:title" value={data.og.title} copy />
                  <Row label="og:description" value={data.og.description} copy />
                  <Row label="og:image" value={data.og.image} copy />
                  <Row label="og:url" value={data.og.url} copy />
                  <Row label="og:type" value={data.og.type} />
                  <Row label="og:site_name" value={data.og.siteName} />
                </div>
              </div>
              {data.og.image && <img src={data.og.image} alt="OG Image preview" className="w-full rounded-xl border border-[var(--border)] object-cover max-h-32" />}
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-2">Twitter Card</p>
                <div className="bg-[var(--bg-secondary)] rounded-xl border border-[var(--border)] p-3 space-y-0">
                  <Row label="twitter:card" value={data.twitter.card} />
                  <Row label="twitter:title" value={data.twitter.title} copy />
                  <Row label="twitter:description" value={data.twitter.description} copy />
                  <Row label="twitter:image" value={data.twitter.image} copy />
                  <Row label="twitter:site" value={data.twitter.site} />
                </div>
              </div>
            </div>
          )}

          {tab === 'structure' && (
            <div className="space-y-3">
              {data.headings.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-2">Headings ({data.headings.length})</p>
                  <div className="space-y-1">
                    {data.headings.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs" style={{ paddingLeft: `${(h.level - 1) * 12}px` }}>
                        <Badge variant={h.level === 1 ? 'primary' : h.level === 2 ? 'secondary' : 'default'} size="sm">H{h.level}</Badge>
                        <span className="text-[var(--text-primary)] leading-relaxed">{h.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {data.schemaTypes.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-2">Schema.org Types</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.schemaTypes.map((t, i) => <Badge key={i} variant="primary">{t}</Badge>)}
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-2">Images ({data.images.length})</p>
                <div className="space-y-1">
                  {data.images.slice(0, 8).map((img, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)]">
                      {img.src && <img src={img.src} alt="" className="h-8 w-10 object-cover rounded flex-shrink-0" />}
                      <div className="min-w-0">
                        <p className="text-xs text-[var(--text-primary)] truncate">{img.alt || <span className="text-red-400 italic">No alt text</span>}</p>
                        <p className="text-xs text-[var(--text-tertiary)]">{img.width}×{img.height}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'issues' && (
            <div>
              {data.issues.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">✅</div>
                  <p className="text-sm font-semibold text-green-600">No SEO issues found!</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-1">Score: {data.score}/100</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[var(--text-tertiary)]">{data.issues.length} issue{data.issues.length !== 1 ? 's' : ''} found</p>
                  {data.issues.map((issue, i) => (
                    <div key={i} className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 dark:bg-amber-900/20 dark:border-amber-800">
                      <span className="text-amber-500 flex-shrink-0">⚠</span>
                      <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">{issue}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
