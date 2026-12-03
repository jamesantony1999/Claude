import React, { useState, useEffect } from 'react'
import { useToast } from '@bu/hooks'
import { Button, Input, SearchInput, EmptyState, Badge, ConfirmDialog, LoadingState } from '@bu/ui'
import { storageGet, storageSet } from '@bu/storage'

interface TabInfo { url: string; title: string; favIconUrl?: string }
interface Session { id: string; name: string; tabs: TabInfo[]; savedAt: number }

export default function App() {
  const { show } = useToast()
  const [sessions, setSessionsState] = useState<Session[]>([])
  useEffect(() => { storageGet<Session[]>('tabsaver-sessions').then((v) => setSessionsState(v ?? [])) }, [])
  function setSessions(update: Session[] | ((prev: Session[]) => Session[])) {
    setSessionsState((prev) => {
      const next = typeof update === 'function' ? (update as (p: Session[]) => Session[])(prev) : update
      storageSet('tabsaver-sessions', next)
      return next
    })
  }
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'sessions' | 'save'>('sessions')
  const [sessionName, setSessionName] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  async function saveCurrentTabs() {
    if (!sessionName.trim()) { show('Enter a session name', 'error'); return }
    setLoading(true)
    try {
      const tabs = await chrome.tabs.query({ currentWindow: true })
      const tabInfos: TabInfo[] = tabs.filter((t) => t.url).map((t) => ({ url: t.url!, title: t.title || t.url!, favIconUrl: t.favIconUrl }))
      if (tabInfos.length === 0) { show('No tabs to save', 'error'); return }
      const session: Session = { id: Date.now().toString(36), name: sessionName.trim(), tabs: tabInfos, savedAt: Date.now() }
      setSessions([session, ...sessions])
      setSessionName('')
      setTab('sessions')
      show(`Saved ${tabInfos.length} tabs`, 'success')
    } catch {
      show('Could not read tabs', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function restoreSession(session: Session, newWindow = false) {
    try {
      if (newWindow) {
        await chrome.windows.create({ url: session.tabs[0].url })
        for (const t of session.tabs.slice(1)) await chrome.tabs.create({ url: t.url })
      } else {
        for (const t of session.tabs) await chrome.tabs.create({ url: t.url })
      }
      show(`Opened ${session.tabs.length} tabs`, 'success')
    } catch {
      show('Could not restore session', 'error')
    }
  }

  function deleteSession(id: string) {
    setSessions(sessions.filter((s) => s.id !== id))
    setDeleteId(null)
    show('Session deleted', 'info')
  }

  function exportSession(session: Session) {
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${session.name.replace(/\s+/g, '-')}.json`
    a.click()
  }

  async function importSession() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      try {
        const text = await file.text()
        const data = JSON.parse(text) as Session
        if (!data.name || !Array.isArray(data.tabs)) throw new Error('Invalid format')
        const imported: Session = { ...data, id: Date.now().toString(36), savedAt: Date.now() }
        setSessions([imported, ...sessions])
        show(`Imported "${data.name}"`, 'success')
      } catch {
        show('Invalid session file', 'error')
      }
    }
    input.click()
  }

  const filtered = sessions.filter((s) => !search || s.name.toLowerCase().includes(search.toLowerCase()))

  const TABS = [
    { id: 'sessions', label: 'Sessions', icon: '💾' },
    { id: 'save', label: 'Save Current', icon: '➕' },
  ] as const

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 380, minHeight: 460 }}>
      {/* Gradient header */}
      <div style={{ background: 'linear-gradient(135deg, #0F766E 0%, #0D9488 100%)' }} className="px-4 pt-4 pb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl shadow-sm">📑</div>
            <div>
              <h1 className="text-white font-bold text-base leading-tight">TabSaver</h1>
              <p className="text-teal-200 text-xs">Save & restore tab sessions</p>
            </div>
          </div>
          <div className="bg-white/15 rounded-xl px-2.5 py-1 text-center">
            <span className="text-white font-bold text-sm">{sessions.length}</span>
            <p className="text-teal-200 text-xs leading-none">sessions</p>
          </div>
        </div>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs transition-all ${tab === t.id ? 'bg-white text-teal-700 font-semibold shadow-sm' : 'bg-white/15 text-white hover:bg-white/25'}`}>
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
          <button onClick={importSession}
            className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white/15 text-white hover:bg-white/25 transition-all">
            ↑ Import
          </button>
        </div>
      </div>

      {tab === 'sessions' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search sessions…" />
          {filtered.length === 0 ? (
            <EmptyState title={search ? 'No matches' : 'No sessions saved'} description={search ? 'Try a different search.' : 'Switch to "Save Current" to save your tabs.'} />
          ) : (
            filtered.map((session) => (
              <div key={session.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] overflow-hidden hover:border-teal-300 transition-colors">
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{session.name}</p>
                      <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{session.tabs.length} tabs · {new Date(session.savedAt).toLocaleString()}</p>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => setExpandedId(expandedId === session.id ? null : session.id)}
                        className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-[var(--bg-primary)] text-[var(--text-tertiary)] text-xs transition-colors">
                        {expandedId === session.id ? '▲' : '▼'}
                      </button>
                      <button onClick={() => exportSession(session)}
                        className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-[var(--bg-primary)] text-[var(--text-tertiary)] text-xs transition-colors">
                        ↓
                      </button>
                      <button onClick={() => setDeleteId(session.id)}
                        className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-400 text-xs transition-colors">
                        ✕
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => restoreSession(session)}
                      className="flex-1 h-7 text-xs font-semibold rounded-lg bg-teal-500 text-white hover:bg-teal-600 transition-colors">
                      Open in Current
                    </button>
                    <button onClick={() => restoreSession(session, true)}
                      className="flex-1 h-7 text-xs font-medium rounded-lg border border-[var(--border)] text-[var(--text-primary)] hover:border-teal-400 transition-colors">
                      New Window
                    </button>
                  </div>
                </div>
                {expandedId === session.id && (
                  <div className="border-t border-[var(--border)] px-3 py-2 space-y-1 max-h-40 overflow-y-auto">
                    {session.tabs.map((t, i) => (
                      <div key={i} className="flex items-center gap-2 py-0.5">
                        {t.favIconUrl ? <img src={t.favIconUrl} alt="" className="h-4 w-4 rounded flex-shrink-0" /> : <span className="h-4 w-4 flex-shrink-0 text-xs flex items-center justify-center text-[var(--text-tertiary)]">🔗</span>}
                        <span className="text-xs text-[var(--text-secondary)] truncate">{t.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="p-4 space-y-4">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">Session name</label>
            <input
              type="text"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveCurrentTabs() }}
              className="w-full h-10 px-3 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              placeholder='e.g. "Morning research", "Project X"'
            />
          </div>

          <div className="p-3 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-xl">
            <p className="text-xs text-teal-700 dark:text-teal-300 leading-relaxed">
              All currently open tabs in this window will be saved to this session. You can restore them later from the Sessions tab.
            </p>
          </div>

          <button
            onClick={saveCurrentTabs}
            disabled={loading || !sessionName.trim()}
            className="w-full h-11 text-sm font-semibold rounded-xl bg-teal-500 text-white hover:bg-teal-600 disabled:opacity-50 transition-colors shadow-sm flex items-center justify-center gap-2">
            {loading ? '…' : '💾 Save All Tabs as Session'}
          </button>
        </div>
      )}

      {deleteId && (
        <ConfirmDialog
          title="Delete Session"
          message={`Delete "${sessions.find((s) => s.id === deleteId)?.name}"? This cannot be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          onConfirm={() => deleteSession(deleteId)}
          onCancel={() => setDeleteId(null)}
          variant="danger"
        />
      )}
    </div>
  )
}
