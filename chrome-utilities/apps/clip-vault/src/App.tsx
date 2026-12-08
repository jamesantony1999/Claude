import React, { useState, useEffect, useMemo } from 'react'
import { useToast } from '@chrome-utils/ui'
import { copyToClipboard } from '@chrome-utils/utilities'

const BLUE = '#2563EB'
const STORAGE_KEY = 'clipvault-clips'
const SETTINGS_KEY = 'clipvault-settings'

type ClipCategory = 'personal'|'work'|'email'|'marketing'|'development'|'links'|'notes'
interface Clip { id: string; title: string; content: string; category: ClipCategory; pinned: boolean; favorite: boolean; tags: string[]; createdAt: number; updatedAt: number; usageCount: number; source: 'manual'|'auto' }
interface Settings { autoCapture: boolean; paused: boolean; excludedHosts: string[] }

const DEFAULT_SETTINGS: Settings = { autoCapture: false, paused: false, excludedHosts: [] }
const CATEGORIES: { id: ClipCategory; label: string; icon: string }[] = [
  { id: 'personal', label: 'Personal', icon: '👤' },
  { id: 'work', label: 'Work', icon: '💼' },
  { id: 'email', label: 'Email', icon: '✉️' },
  { id: 'marketing', label: 'Marketing', icon: '📢' },
  { id: 'development', label: 'Dev', icon: '💻' },
  { id: 'links', label: 'Links', icon: '🔗' },
  { id: 'notes', label: 'Notes', icon: '📝' },
]

function genId() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}` }

async function loadClips(): Promise<Clip[]> {
  if (typeof chrome === 'undefined' || !chrome.storage) return []
  const r = await chrome.storage.local.get(STORAGE_KEY)
  return (r[STORAGE_KEY] as Clip[]) ?? []
}
async function saveClips(clips: Clip[]): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [STORAGE_KEY]: clips })
}
async function loadSettings(): Promise<Settings> {
  if (typeof chrome === 'undefined' || !chrome.storage) return DEFAULT_SETTINGS
  const r = await chrome.storage.local.get(SETTINGS_KEY)
  return (r[SETTINGS_KEY] as Settings) ?? DEFAULT_SETTINGS
}
async function saveSettings(s: Settings): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [SETTINGS_KEY]: s })
}

function NInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v:string)=>void; placeholder?: string }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>{label}</div>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: '100%', height: 36, padding: '0 10px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827', boxSizing: 'border-box' }} />
    </div>
  )
}

export default function App() {
  const { show } = useToast()
  const [clips, setClipsState] = useState<Clip[]>([])
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS)
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState<ClipCategory|'all'>('all')
  const [view, setView] = useState<'list'|'add'|'edit'|'settings'>('list')
  const [editingClip, setEditingClip] = useState<Clip|null>(null)
  const [form, setForm] = useState({ title:'', content:'', category:'personal' as ClipCategory })

  useEffect(() => {
    loadClips().then(setClipsState)
    loadSettings().then(setSettingsState)
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
        if (area !== 'local') return
        if (changes[STORAGE_KEY]) setClipsState((changes[STORAGE_KEY].newValue as Clip[]) ?? [])
        if (changes[SETTINGS_KEY]) setSettingsState((changes[SETTINGS_KEY].newValue as Settings) ?? DEFAULT_SETTINGS)
      }
      chrome.storage.onChanged.addListener(listener)
      return () => chrome.storage.onChanged.removeListener(listener)
    }
  }, [])

  async function updateSettings(patch: Partial<Settings>) {
    const updated = { ...settings, ...patch }
    setSettingsState(updated); await saveSettings(updated)
  }

  async function enableAutoCapture() {
    await updateSettings({ autoCapture: true })
    show('Auto-capture enabled! Copy any text on a webpage to save it.', 'success')
  }

  const filtered = useMemo(() => {
    let r = clips
    if (filterCat !== 'all') r = r.filter((c) => c.category === filterCat)
    if (search) { const q = search.toLowerCase(); r = r.filter((c) => c.title.toLowerCase().includes(q) || c.content.toLowerCase().includes(q)) }
    return [...r].sort((a, b) => { if (a.pinned !== b.pinned) return a.pinned ? -1 : 1; return b.updatedAt - a.updatedAt })
  }, [clips, search, filterCat])

  async function handleSave() {
    if (!form.content.trim()) { show('Content required', 'error'); return }
    const now = Date.now()
    let updated: Clip[]
    if (editingClip) {
      updated = clips.map((c) => c.id === editingClip.id ? { ...c, title: form.title, content: form.content, category: form.category, updatedAt: now } : c)
    } else {
      const clip: Clip = { id: genId(), title: form.title || form.content.slice(0, 40), content: form.content, category: form.category, pinned: false, favorite: false, tags: [], createdAt: now, updatedAt: now, usageCount: 0, source: 'manual' }
      updated = [clip, ...clips]
    }
    await saveClips(updated); setClipsState(updated); setView('list'); setEditingClip(null); setForm({ title: '', content: '', category: 'personal' })
    show(editingClip ? 'Updated' : 'Saved!', 'success')
  }

  async function handleCopy(clip: Clip) {
    await copyToClipboard(clip.content)
    const updated = clips.map((c) => c.id === clip.id ? { ...c, usageCount: c.usageCount + 1, updatedAt: Date.now() } : c)
    await saveClips(updated); setClipsState(updated); show('Copied!', 'success')
  }

  async function handleDelete(id: string) {
    const updated = clips.filter((c) => c.id !== id)
    await saveClips(updated); setClipsState(updated); show('Deleted', 'info')
  }

  async function togglePin(clip: Clip) {
    const updated = clips.map((c) => c.id === clip.id ? { ...c, pinned: !c.pinned } : c)
    await saveClips(updated); setClipsState(updated)
  }

  if (view === 'add' || view === 'edit') {
    return (
      <div style={{ width: 360, minHeight: 480, background: '#fff', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', borderBottom: '1px solid #E8ECF4' }}>
          <button onClick={() => { setView('list'); setEditingClip(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: BLUE, fontSize: 16 }}>←</button>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{view === 'edit' ? 'Edit Clip' : 'New Clip'}</span>
        </div>
        <div style={{ flex: 1, padding: 16 }}>
          <NInput label="Title (optional)" value={form.title} onChange={(v) => setForm((f) => ({ ...f, title: v }))} placeholder="Clip title…" />
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Content *</div>
            <textarea value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} rows={6} placeholder="Paste or type your content here…"
              style={{ width: '100%', padding: '8px 10px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827', resize: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Category</div>
            <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ClipCategory }))}
              style={{ width: '100%', height: 36, padding: '0 10px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827' }}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
            </select>
          </div>
          <button onClick={handleSave} style={{ width: '100%', height: 40, fontSize: 13, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer' }}>
            {view === 'edit' ? 'Update Clip' : 'Save Clip'}
          </button>
        </div>
      </div>
    )
  }

  if (view === 'settings') {
    return (
      <div style={{ width: 360, minHeight: 480, background: '#fff', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 16px', borderBottom: '1px solid #E8ECF4' }}>
          <button onClick={() => setView('list')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: BLUE, fontSize: 16 }}>←</button>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Auto-Capture Settings</span>
        </div>
        <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ background: '#F8FAFC', border: '1px solid #E8ECF4', borderRadius: 10, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>Auto-capture from webpages</div>
                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>Save text you copy on any website automatically.</div>
              </div>
              <button onClick={() => settings.autoCapture ? updateSettings({ autoCapture: false }) : enableAutoCapture()}
                style={{ width: 44, height: 24, borderRadius: 12, border: 'none', background: settings.autoCapture ? BLUE : '#D1D5DB', cursor: 'pointer', position: 'relative', flexShrink: 0 }}>
                <span style={{ position: 'absolute', top: 2, left: settings.autoCapture ? 22 : 2, width: 20, height: 20, borderRadius: '50%', background: '#fff', transition: 'left .2s' }} />
              </button>
            </div>
          </div>
          {settings.autoCapture && (
            <div style={{ background: '#F8FAFC', border: '1px solid #E8ECF4', borderRadius: 10, padding: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>Pause capture</div>
                  <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>Temporarily stop saving new copies.</div>
                </div>
                <button onClick={() => updateSettings({ paused: !settings.paused })}
                  style={{ width: 44, height: 24, borderRadius: 12, border: 'none', background: settings.paused ? '#F59E0B' : '#D1D5DB', cursor: 'pointer', position: 'relative', flexShrink: 0 }}>
                  <span style={{ position: 'absolute', top: 2, left: settings.paused ? 22 : 2, width: 20, height: 20, borderRadius: '50%', background: '#fff', transition: 'left .2s' }} />
                </button>
              </div>
            </div>
          )}
          <div style={{ background: '#F0F7FF', border: '1px solid #BFDBFE', borderRadius: 10, padding: 12, fontSize: 12, color: '#1E40AF', lineHeight: 1.6 }}>
            Auto-capture only sees text you copy from web pages in this browser. It never reads passwords or card fields.
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ width: 360, minHeight: 480, background: '#fff', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '14px 14px 0', borderBottom: '1px solid #E8ECF4' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EBF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>✂️</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>ClipVault</div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>{clips.length} clips saved</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setView('settings')} style={{ height: 28, padding: '0 10px', fontSize: 11, fontWeight: settings.autoCapture ? 600 : 400, border: `1.5px solid ${settings.autoCapture ? BLUE : '#E8ECF4'}`, borderRadius: 7, background: settings.autoCapture ? '#EBF3FF' : '#fff', color: settings.autoCapture ? BLUE : '#6B7280', cursor: 'pointer' }}>
              {settings.autoCapture ? '⚡ Auto' : '⚙ Auto'}
            </button>
            <button onClick={() => setView('add')} style={{ height: 28, padding: '0 12px', fontSize: 12, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer' }}>+ New</button>
          </div>
        </div>
        <div style={{ marginBottom: 10 }}>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clips…"
            style={{ width: '100%', height: 34, padding: '0 12px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827', boxSizing: 'border-box', marginBottom: 8 }} />
          <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 2 }}>
            <button onClick={() => setFilterCat('all')} style={{ height: 24, padding: '0 10px', fontSize: 11, border: `1px solid ${filterCat === 'all' ? BLUE : '#E8ECF4'}`, borderRadius: 12, background: filterCat === 'all' ? '#EBF3FF' : '#fff', color: filterCat === 'all' ? BLUE : '#6B7280', cursor: 'pointer', whiteSpace: 'nowrap' }}>All</button>
            {CATEGORIES.map((cat) => (
              <button key={cat.id} onClick={() => setFilterCat(cat.id === filterCat ? 'all' : cat.id)}
                style={{ height: 24, padding: '0 8px', fontSize: 11, border: `1px solid ${filterCat === cat.id ? BLUE : '#E8ECF4'}`, borderRadius: 12, background: filterCat === cat.id ? '#EBF3FF' : '#fff', color: filterCat === cat.id ? BLUE : '#6B7280', cursor: 'pointer', whiteSpace: 'nowrap' }}>{cat.icon}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#9CA3AF' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>✂️</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#6B7280' }}>{search ? 'No matches' : 'No clips yet'}</div>
            <div style={{ fontSize: 11, marginTop: 4 }}>Click "+ New" to add your first clip</div>
          </div>
        ) : filtered.map((clip) => (
          <div key={clip.id} style={{ padding: 10, borderRadius: 10, border: '1px solid #E8ECF4', background: '#F8FAFC', marginBottom: 6 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                  {clip.pinned && <span style={{ fontSize: 11 }}>📌</span>}
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{clip.title}</span>
                  {clip.source === 'auto' && <span style={{ fontSize: 10, background: '#EBF3FF', color: BLUE, borderRadius: 4, padding: '1px 4px', flexShrink: 0 }}>auto</span>}
                  <span style={{ fontSize: 13, flexShrink: 0 }}>{CATEGORIES.find((c) => c.id === clip.category)?.icon}</span>
                </div>
                <div style={{ fontSize: 12, color: '#6B7280', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{clip.content}</div>
              </div>
              <button onClick={() => handleCopy(clip)} style={{ height: 30, padding: '0 12px', fontSize: 12, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer', flexShrink: 0 }}>Copy</button>
            </div>
            <div style={{ display: 'flex', gap: 10, borderTop: '1px solid #E8ECF4', paddingTop: 6 }}>
              <button onClick={() => togglePin(clip)} style={{ fontSize: 11, color: '#9CA3AF', background: 'none', border: 'none', cursor: 'pointer' }}>{clip.pinned ? 'Unpin' : 'Pin'}</button>
              <button onClick={() => { setEditingClip(clip); setForm({ title: clip.title, content: clip.content, category: clip.category }); setView('edit') }} style={{ fontSize: 11, color: '#9CA3AF', background: 'none', border: 'none', cursor: 'pointer' }}>Edit</button>
              <button onClick={() => handleDelete(clip.id)} style={{ fontSize: 11, color: '#FCA5A5', background: 'none', border: 'none', cursor: 'pointer' }}>Delete</button>
              {clip.usageCount > 0 && <span style={{ marginLeft: 'auto', fontSize: 11, color: '#D1D5DB' }}>Used {clip.usageCount}×</span>}
            </div>
          </div>
        ))}
      </div>
      <a
        href="https://buymeacoffee.com/jamesantony"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8, margin: '8px 12px 10px', padding: '10px 0', borderRadius: 10,
          fontSize: 13, fontWeight: 600, color: '#111827', textDecoration: 'none',
          background: '#FFDD00', boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFC800' }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFDD00' }}
      >
        ☕ Buy me a coffee
      </a>
    </div>
  )
}
