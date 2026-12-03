import React, { useState, useEffect, useMemo } from 'react'
import { useToast } from '@bu/hooks'
import { Button, Badge, EmptyState, SearchInput } from '@bu/ui'
import { copyToClipboard } from '@bu/utils'
import { storageGet, storageSet } from '@bu/storage'

interface HistoryEntry {
  id: string
  text: string
  wordCount: number
  charCount: number
  timestamp: number
  label: string
}

interface Stats {
  words: number
  chars: number
  charsNoSpaces: number
  sentences: number
  paragraphs: number
  readingTime: number
  speakingTime: number
  avgWordLength: number
  uniqueWords: number
}

function computeStats(text: string): Stats {
  const words = text.trim() ? text.trim().split(/\s+/) : []
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0)
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0)
  const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))).size
  const totalWordLen = words.reduce((sum, w) => sum + w.replace(/[^a-zA-Z]/g, '').length, 0)
  return {
    words: words.length,
    chars: text.length,
    charsNoSpaces: text.replace(/\s/g, '').length,
    sentences: sentences.length,
    paragraphs: paragraphs.length,
    readingTime: Math.ceil(words.length / 238),
    speakingTime: Math.ceil(words.length / 150),
    avgWordLength: words.length ? parseFloat((totalWordLen / words.length).toFixed(1)) : 0,
    uniqueWords,
  }
}

interface KeywordEntry { word: string; count: number; density: number }
function computeKeywords(text: string): KeywordEntry[] {
  const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'but', 'not', 'with', 'it', 'this', 'that', 'be', 'as', 'by', 'from', 'up', 'do', 'if'])
  const words = text.toLowerCase().split(/\s+/).map((w) => w.replace(/[^a-z]/g, '')).filter((w) => w.length > 2 && !stopWords.has(w))
  const counts: Record<string, number> = {}
  words.forEach((w) => { counts[w] = (counts[w] ?? 0) + 1 })
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([word, count]) => ({ word, count, density: parseFloat(((count / words.length) * 100).toFixed(2)) }))
}

const PLATFORMS = [
  { name: 'Twitter / X', limit: 280, icon: '𝕏' },
  { name: 'LinkedIn Post', limit: 3000, icon: 'in' },
  { name: 'Instagram Caption', limit: 2200, icon: '📸' },
  { name: 'Facebook Post', limit: 63206, icon: 'f' },
  { name: 'Meta Ad', limit: 125, icon: '📢' },
  { name: 'Google Ad Headline', limit: 30, icon: 'G' },
  { name: 'YouTube Title', limit: 100, icon: '▶' },
  { name: 'SMS', limit: 160, icon: '💬' },
  { name: 'Email Subject', limit: 60, icon: '✉' },
]

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 text-center hover:border-violet-300 transition-colors">
      <p className="text-lg font-bold text-[var(--text-primary)] leading-tight">{value}</p>
      <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-tight">{label}</p>
      {sub && <p className="text-xs text-violet-500 mt-0.5">{sub}</p>}
    </div>
  )
}

export default function App() {
  const { show } = useToast()
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'analyze' | 'keywords' | 'social' | 'history'>('analyze')
  const [history, setHistoryState] = useState<HistoryEntry[]>([])
  useEffect(() => { storageGet<HistoryEntry[]>('wcp-history').then((v) => setHistoryState(v ?? [])) }, [])
  function setHistory(update: HistoryEntry[] | ((prev: HistoryEntry[]) => HistoryEntry[])) {
    setHistoryState((prev) => {
      const next = typeof update === 'function' ? (update as (p: HistoryEntry[]) => HistoryEntry[])(prev) : update
      storageSet('wcp-history', next)
      return next
    })
  }

  const stats = useMemo(() => computeStats(text), [text])
  const keywords = useMemo(() => computeKeywords(text), [text])

  const seoIssues: string[] = []
  if (stats.words < 300) seoIssues.push('Under 300 words — too short for most SEO')
  if (stats.words > 2500) seoIssues.push('Over 2500 words — consider splitting')
  if (stats.sentences > 0 && stats.words / stats.sentences > 25) seoIssues.push('Average sentence too long (>25 words)')
  if (keywords.length > 0 && keywords[0].density > 5) seoIssues.push(`"${keywords[0].word}" used too often (${keywords[0].density}%)`)

  function saveHistory() {
    if (!text.trim()) return
    const entry: HistoryEntry = { id: Date.now().toString(36), text, wordCount: stats.words, charCount: stats.chars, timestamp: Date.now(), label: text.slice(0, 40) + (text.length > 40 ? '…' : '') }
    setHistory([entry, ...history].slice(0, 20))
    show('Saved to history', 'success')
  }

  const filteredHistory = history.filter((h) => !search || h.label.toLowerCase().includes(search.toLowerCase()))

  const TABS = [
    { id: 'analyze', label: 'Analyze', icon: '📊' },
    { id: 'keywords', label: 'Keywords', icon: '🔑' },
    { id: 'social', label: 'Social', icon: '📱' },
    { id: 'history', label: 'History', icon: '🕐', badge: history.length },
  ] as const

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 420, minHeight: 480 }}>
      {/* Gradient header */}
      <div style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #9333EA 100%)' }} className="px-4 pt-4 pb-4">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl shadow-sm">📝</div>
          <div>
            <h1 className="text-white font-bold text-base leading-tight">WordCounter Pro</h1>
            <p className="text-purple-200 text-xs">Text analysis & SEO checker</p>
          </div>
          {text && (
            <div className="ml-auto bg-white/15 rounded-lg px-2 py-1">
              <span className="text-white text-sm font-bold">{stats.words.toLocaleString()}</span>
              <span className="text-purple-200 text-xs ml-1">words</span>
            </div>
          )}
        </div>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id as typeof tab)}
              className={`relative flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs flex-shrink-0 transition-all ${tab === t.id ? 'bg-white text-purple-700 font-semibold shadow-sm' : 'bg-white/15 text-white hover:bg-white/25'}`}>
              <span>{t.icon}</span>
              <span className="hidden sm:inline">{t.label}</span>
              {'badge' in t && t.badge > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 bg-purple-400 text-white text-[9px] rounded-full flex items-center justify-center font-bold">{t.badge}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {tab === 'analyze' && (
        <div className="flex-1 p-3 space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-28 p-3 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
            placeholder="Paste or type your text here…" />
          <div className="grid grid-cols-3 gap-2">
            <StatCard label="Words" value={stats.words.toLocaleString()} />
            <StatCard label="Characters" value={stats.chars.toLocaleString()} />
            <StatCard label="No Spaces" value={stats.charsNoSpaces.toLocaleString()} />
            <StatCard label="Sentences" value={stats.sentences} />
            <StatCard label="Paragraphs" value={stats.paragraphs} />
            <StatCard label="Unique Words" value={stats.uniqueWords} />
            <StatCard label="Reading Time" value={`${stats.readingTime} min`} sub="~238 wpm" />
            <StatCard label="Speaking Time" value={`${stats.speakingTime} min`} sub="~150 wpm" />
            <StatCard label="Avg Word Len" value={`${stats.avgWordLength} ch`} />
          </div>
          {seoIssues.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 dark:bg-amber-900/20 dark:border-amber-800">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1.5">⚠ SEO Suggestions</p>
              {seoIssues.map((issue, i) => <p key={i} className="text-xs text-amber-600 dark:text-amber-400">• {issue}</p>)}
            </div>
          )}
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => copyToClipboard(`Words: ${stats.words} | Chars: ${stats.chars} | Reading: ${stats.readingTime} min`).then(() => show('Copied!', 'success'))}>Copy Stats</Button>
            <Button size="sm" onClick={saveHistory}>Save to History</Button>
          </div>
        </div>
      )}

      {tab === 'keywords' && (
        <div className="flex-1 p-3">
          {keywords.length === 0 ? (
            <EmptyState title="No text" description="Enter text in the Analyze tab first." />
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs text-[var(--text-tertiary)] mb-2">Top {keywords.length} keywords (stop words excluded)</p>
              {keywords.map((kw) => (
                <div key={kw.word} className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--text-primary)] w-28 truncate">{kw.word}</span>
                  <div className="flex-1 h-2 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.min((kw.count / keywords[0].count) * 100, 100)}%`, background: 'linear-gradient(90deg, #7C3AED, #9333EA)' }} />
                  </div>
                  <span className="text-xs text-[var(--text-secondary)] w-8 text-right">{kw.count}×</span>
                  <span className="text-xs text-purple-500 w-10 text-right">{kw.density}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'social' && (
        <div className="flex-1 p-3 space-y-1.5">
          <p className="text-xs text-[var(--text-tertiary)] mb-2">Character count: {stats.chars}</p>
          {PLATFORMS.map((p) => {
            const used = stats.chars
            const over = used > p.limit
            const pct = Math.min((used / p.limit) * 100, 100)
            return (
              <div key={p.name} className={`p-2.5 rounded-xl border transition-colors ${over ? 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800' : 'border-[var(--border)] bg-[var(--bg-secondary)]'}`}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-mono bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 rounded px-1">{p.icon}</span>
                    <span className="text-xs font-medium text-[var(--text-primary)]">{p.name}</span>
                  </div>
                  <span className={`text-xs font-semibold ${over ? 'text-red-500' : 'text-[var(--text-secondary)]'}`}>{used}/{p.limit}{over ? ` (+${used - p.limit})` : ''}</span>
                </div>
                <div className="h-1.5 bg-[var(--bg-primary)] rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: over ? '#EF4444' : 'linear-gradient(90deg, #7C3AED, #9333EA)' }} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'history' && (
        <div className="flex-1 p-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search history…" className="mb-2" />
          {filteredHistory.length === 0 ? (
            <EmptyState title="No history" description="Save analyzed text to see it here." />
          ) : (
            <div className="space-y-1.5">
              {filteredHistory.map((h) => (
                <div key={h.id} className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-purple-300 transition-colors cursor-pointer" onClick={() => { setText(h.text); setTab('analyze') }}>
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{h.label}</p>
                  <div className="flex gap-2 mt-1">
                    <span className="text-xs text-[var(--text-tertiary)]">{h.wordCount} words</span>
                    <span className="text-xs text-[var(--text-tertiary)]">·</span>
                    <span className="text-xs text-[var(--text-tertiary)]">{new Date(h.timestamp).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
              <Button size="sm" variant="secondary" fullWidth onClick={() => { setHistory([]); show('History cleared', 'info') }}>Clear History</Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
