import React, { useState, useEffect, useCallback } from 'react'
import { analyzeText, getKeywords, formatReadingTime, SOCIAL_LIMITS, SEO_LIMITS } from './analyze'
import { useToast, ToastProvider } from '@bu/hooks'
import { Button, Tabs, TabList, Tab, TabPanel, EmptyState, Badge, SearchInput } from '@bu/ui'
import { copyToClipboard, downloadText } from '@bu/utils'
import { storageGet, storageSet } from '@bu/storage'

interface HistoryEntry { id: string; preview: string; stats: ReturnType<typeof analyzeText>; ts: number }
const HISTORY_KEY = 'wcp-history'
const MAX_HISTORY = 20

function AppInner() {
  const { show } = useToast()
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const stats = analyzeText(text)
  const keywords = text.trim() ? getKeywords(text, 3, 15) : []

  useEffect(() => {
    storageGet<HistoryEntry[]>(HISTORY_KEY).then((h) => setHistory((h as HistoryEntry[]) ?? []))
  }, [])

  const saveToHistory = useCallback(async (t: string) => {
    if (!t.trim()) return
    const entry: HistoryEntry = {
      id: Date.now().toString(36),
      preview: t.slice(0, 60),
      stats: analyzeText(t),
      ts: Date.now(),
    }
    const updated = [entry, ...history].slice(0, MAX_HISTORY)
    setHistory(updated)
    await storageSet(HISTORY_KEY, updated)
  }, [history])

  const handleSave = () => { saveToHistory(text); show('Saved to history', 'success') }

  const handleCopyReport = async () => {
    const s = stats
    const report = [
      `WordCounter Pro Report`,
      `─────────────────────`,
      `Words: ${s.wordCount}`,
      `Characters (with spaces): ${s.charCount}`,
      `Characters (no spaces): ${s.charCountNoSpaces}`,
      `Sentences: ${s.sentenceCount}`,
      `Paragraphs: ${s.paragraphCount}`,
      `Lines: ${s.lineCount}`,
      `Reading time: ${formatReadingTime(s.readingTimeMin)}`,
      `Speaking time: ${formatReadingTime(s.speakingTimeMin)}`,
      `Avg word length: ${s.avgWordLength}`,
      `Unique words: ${s.uniqueWords}`,
    ].join('\n')
    if (await copyToClipboard(report)) show('Report copied!', 'success')
    else show('Copy failed', 'error')
  }

  const handleExportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Words', stats.wordCount],
      ['Characters (with spaces)', stats.charCount],
      ['Characters (no spaces)', stats.charCountNoSpaces],
      ['Sentences', stats.sentenceCount],
      ['Paragraphs', stats.paragraphCount],
      ['Lines', stats.lineCount],
      ['Unique words', stats.uniqueWords],
      ['Avg word length', stats.avgWordLength],
    ]
    downloadText(rows.map((r) => r.join(',')).join('\n'), 'wordcount-report.csv', 'text/csv')
  }

  const charLen = [...text].length

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 500 }}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>W</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">WordCounter Pro</span>
      </div>

      <Tabs defaultTab="analyze">
        <TabList>
          <Tab id="analyze">Analyze</Tab>
          <Tab id="keywords">Keywords</Tab>
          <Tab id="social">Limits</Tab>
          <Tab id="history">History</Tab>
        </TabList>

        <TabPanel id="analyze">
          <div className="p-3 space-y-3">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type your text here..."
              className="w-full p-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] resize-none"
              rows={6}
            />
            <div className="grid grid-cols-3 gap-1.5">
              {[
                ['Words', stats.wordCount],
                ['Characters', stats.charCount],
                ['No Spaces', stats.charCountNoSpaces],
                ['Sentences', stats.sentenceCount],
                ['Paragraphs', stats.paragraphCount],
                ['Lines', stats.lineCount],
                ['Unique Words', stats.uniqueWords],
                ['Avg Word Len', stats.avgWordLength],
                ['Reading', formatReadingTime(stats.readingTimeMin)],
              ].map(([label, val]) => (
                <div key={label as string} className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg p-2 text-center">
                  <div className="text-sm font-semibold text-[var(--accent)]">{String(val)}</div>
                  <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">{label}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={!text.trim()}>Save</Button>
              <Button size="sm" variant="secondary" onClick={handleCopyReport} disabled={!text.trim()}>Copy Report</Button>
              <Button size="sm" variant="secondary" onClick={handleExportCSV} disabled={!text.trim()}>CSV</Button>
              <Button size="sm" variant="ghost" onClick={() => { if (confirm('Clear text?')) setText('') }}>Clear</Button>
            </div>

            {/* SEO checks */}
            {text.trim() && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-[var(--text-secondary)]">SEO Character Check</p>
                <div className="flex gap-2 text-xs">
                  <span className={charLen >= SEO_LIMITS.title.min && charLen <= SEO_LIMITS.title.max ? 'text-emerald-500' : 'text-[var(--text-secondary)]'}>
                    Title: {charLen}/{SEO_LIMITS.title.max}
                  </span>
                  <span className={charLen >= SEO_LIMITS.description.min && charLen <= SEO_LIMITS.description.max ? 'text-emerald-500' : 'text-[var(--text-secondary)]'}>
                    Desc: {charLen}/{SEO_LIMITS.description.max}
                  </span>
                </div>
              </div>
            )}
          </div>
        </TabPanel>

        <TabPanel id="keywords">
          <div className="p-3">
            {keywords.length === 0 ? (
              <EmptyState icon="🔑" title="No keywords yet" description="Enter text in the Analyze tab to see keyword frequency." />
            ) : (
              <div className="space-y-1.5">
                {keywords.map((kw) => (
                  <div key={kw.word} className="flex items-center gap-2 text-sm">
                    <div className="flex-1 h-5 bg-[var(--bg-secondary)] rounded overflow-hidden relative">
                      <div className="h-full rounded" style={{ width: `${Math.min(100, kw.density * 10)}%`, background: 'var(--accent)', opacity: 0.3 }} />
                      <span className="absolute inset-0 flex items-center px-2 text-xs text-[var(--text-primary)]">{kw.word}</span>
                    </div>
                    <Badge variant="accent">{kw.count}×</Badge>
                    <span className="text-xs text-[var(--text-secondary)] w-10 text-right">{kw.density}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabPanel>

        <TabPanel id="social">
          <div className="p-3 space-y-1.5">
            {SOCIAL_LIMITS.map((sl) => {
              const over = charLen > sl.limit
              return (
                <div key={sl.platform} className="flex items-center justify-between text-xs py-1 border-b border-[var(--border)] last:border-0">
                  <span className="text-[var(--text-primary)]">{sl.platform}</span>
                  <span className={over ? 'text-red-500 font-medium' : 'text-[var(--text-secondary)]'}>
                    {charLen}/{sl.limit} {over ? '⚠️' : '✓'}
                  </span>
                </div>
              )
            })}
          </div>
        </TabPanel>

        <TabPanel id="history">
          <div className="p-3 space-y-2">
            <SearchInput value={search} onChange={setSearch} placeholder="Search history..." />
            {history.length === 0 ? (
              <EmptyState icon="📋" title="No history" description="Save text analyses to see them here." />
            ) : (
              history
                .filter((h) => !search || h.preview.toLowerCase().includes(search.toLowerCase()))
                .map((h) => (
                  <div key={h.id} className="p-2 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg cursor-pointer hover:border-[var(--accent)]"
                    onClick={() => setText(h.preview)}>
                    <p className="text-xs text-[var(--text-primary)] truncate">{h.preview}</p>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">{h.stats.wordCount} words · {new Date(h.ts).toLocaleDateString()}</p>
                  </div>
                ))
            )}
            {history.length > 0 && (
              <Button size="sm" variant="ghost" className="text-red-500 w-full"
                onClick={async () => { if (confirm('Clear all history?')) { setHistory([]); await storageSet(HISTORY_KEY, []) } }}>
                Clear History
              </Button>
            )}
          </div>
        </TabPanel>
      </Tabs>
    </div>
  )
}

export default function App() {
  return <ToastProvider><AppInner /></ToastProvider>
}
