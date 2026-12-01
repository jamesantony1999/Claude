import React, { useState, useEffect, useMemo } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, Input, SearchInput, EmptyState, Badge, ConfirmDialog, LoadingState } from '@bu/ui'
import { storageGet, storageSet } from '@bu/storage'
import { downloadText } from '@bu/utils'
import { createSession, searchSessions, exportSessionsJSON, importSessionsJSON, getTotalTabs } from './sessions'
import type { Session, SavedWindow, SavedTab } from './sessions'

const SESSIONS_KEY = 'ts-sessions'

function AppInner() {
  const { show } = useToast()
  const [sessions, setSessions] = useState<Session[]>([])
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'sessions' | 'save'>('sessions')
  const [sessionName, setSessionName] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  useEffect(() => { storageGet<Session[]>(SESSIONS_KEY).then((s) => s && setSessions(s)) }, [])

  const saveSessions = async (ss: Session[]) => { setSessions(ss); await storageSet(SESSIONS_KEY, ss) }
  const filtered = useMemo(() => searchSessions(search, sessions), [search, sessions])

  const saveCurrentSession = async () => {
    if (!sessionName.trim()) { show('Enter a session name', 'error'); return }
    setLoading(true)
    try {
      const chromeTabs = await chrome.tabs.query({})
      const windowMap = new Map<number, SavedTab[]>()
      for (const t of chromeTabs) {
        const wid = t.windowId ?? 0
        if (!windowMap.has(wid)) windowMap.set(wid, [])
        windowMap.get(wid)!.push({ url: t.url ?? '', title: t.title ?? '', favIconUrl: t.favIconUrl, pinned: t.pinned ?? false })
      }
      const windows: SavedWindow[] = Array.from(windowMap.entries()).map(([id, tabs]) => ({ id: String(id), tabs }))
      const session = createSession(sessionName.trim(), windows)
      await saveSessions([session, ...sessions])
      setSessionName('')
      setTab('sessions')
      show(`Session saved (${session.tabCount} tabs)`, 'success')
    } catch { show('Failed to read tabs', 'error') }
    setLoading(false)
  }

  const restoreSession = async (session: Session) => {
    try {
      const allTabs = session.windows.flatMap((w) => w.tabs)
      if (allTabs.length === 0) { show('No tabs to restore', 'info'); return }
      await chrome.windows.create({ url: allTabs.map((t) => t.url).filter(Boolean) })
      show(`Restored ${allTabs.length} tabs`, 'success')
    } catch { show('Failed to restore session', 'error') }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const text = await file.text()
    const imported = importSessionsJSON(text)
    if (!imported) { show('Invalid file', 'error'); return }
    await saveSessions([...sessions, ...imported])
    show(`Imported ${imported.length} sessions`, 'success')
  }

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 460 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>T</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">TabSaver</span>
        <span className="ml-auto text-xs text-[var(--text-tertiary)]">{sessions.length} sessions · {getTotalTabs(sessions)} tabs</span>
      </div>

      <div className="flex border-b border-[var(--border)]">
        {(['sessions', 'save'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2 text-xs font-medium border-b-2 transition-colors capitalize ${tab === t ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)]'}`}>
            {t === 'save' ? 'Save Current' : t}
          </button>
        ))}
        <button onClick={() => downloadText(exportSessionsJSON(sessions), 'tabsaver-backup.json', 'application/json')}
          className="px-3 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]" title="Export">⬇ Export</button>
        <label className="px-3 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer" title="Import">
          ⬆ Import<input type="file" accept=".json" className="hidden" onChange={handleImport} />
        </label>
      </div>

      {tab === 'save' && (
        <div className="p-3 space-y-2">
          <Input label="Session name" value={sessionName} onChange={(e) => setSessionName(e.target.value)} placeholder="Morning research, Work setup..." />
          <Button onClick={saveCurrentSession} loading={loading} className="w-full">Save All Open Tabs</Button>
          <p className="text-xs text-[var(--text-tertiary)]">Saves all tabs across all windows as a named session you can restore later.</p>
        </div>
      )}

      {tab === 'sessions' && (
        <div className="flex flex-col">
          <div className="p-2 border-b border-[var(--border)]">
            <SearchInput value={search} onChange={setSearch} placeholder="Search sessions..." />
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: 360 }}>
            {filtered.length === 0 ? (
              <EmptyState icon="💾" title="No saved sessions" description="Save your current tabs as a session to restore them later." action={<Button size="sm" onClick={() => setTab('save')}>Save Session</Button>} />
            ) : filtered.map((s) => (
              <div key={s.id} className="border-b border-[var(--border)]">
                <div className="flex items-center gap-2 p-2 hover:bg-[var(--bg-secondary)]">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{s.name}</p>
                    <p className="text-xs text-[var(--text-tertiary)]">{s.tabCount} tabs · {new Date(s.createdAt).toLocaleDateString()}</p>
                  </div>
                  <button onClick={() => setExpandedId(expandedId === s.id ? null : s.id)} className="text-xs text-[var(--text-secondary)]">{expandedId === s.id ? '▲' : '▼'}</button>
                  <Button size="sm" onClick={() => restoreSession(s)}>Restore</Button>
                  <button onClick={() => setDeleteId(s.id)} className="text-xs text-red-500">🗑️</button>
                </div>
                {expandedId === s.id && (
                  <div className="px-3 pb-2 max-h-40 overflow-y-auto">
                    {s.windows.map((w, wi) => (
                      <div key={w.id}>
                        {s.windows.length > 1 && <p className="text-xs text-[var(--text-tertiary)] mt-1">Window {wi + 1}</p>}
                        {w.tabs.map((t, ti) => (
                          <div key={ti} className="flex items-center gap-1.5 py-0.5">
                            {t.favIconUrl ? <img src={t.favIconUrl} className="w-3 h-3" alt="" /> : <span className="w-3 h-3 text-xs">🌐</span>}
                            <span className="text-xs text-[var(--text-secondary)] truncate">{t.title || t.url}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteId && saveSessions(sessions.filter((s) => s.id !== deleteId)).then(() => show('Deleted', 'info'))} title="Delete Session" message="Remove this session? This cannot be undone." confirmLabel="Delete" danger />
    </div>
  )
}

export default function App() { return <ToastProvider><AppInner /></ToastProvider> }
