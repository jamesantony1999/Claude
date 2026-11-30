import React, { useState, useEffect, useMemo } from 'react'
import { EmptyState, useToast, ConfirmDialog } from '@chrome-utils/ui'
import { copyToClipboard } from '@chrome-utils/utilities'
import type { ClipCategory, Clip } from './types'

const STORAGE_KEY = 'clipvault-clips'
const CATEGORIES: { id: ClipCategory; label: string; icon: string }[] = [
  { id: 'personal', label: 'Personal', icon: '👤' },
  { id: 'work', label: 'Work', icon: '💼' },
  { id: 'email', label: 'Email', icon: '✉️' },
  { id: 'marketing', label: 'Marketing', icon: '📢' },
  { id: 'development', label: 'Dev', icon: '💻' },
  { id: 'links', label: 'Links', icon: '🔗' },
  { id: 'notes', label: 'Notes', icon: '📝' },
]

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

async function loadClips(): Promise<Clip[]> {
  if (typeof chrome === 'undefined' || !chrome.storage) return []
  const r = await chrome.storage.local.get(STORAGE_KEY)
  return (r[STORAGE_KEY] as Clip[]) ?? []
}

async function saveClips(clips: Clip[]): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [STORAGE_KEY]: clips })
}

export default function App() {
  const { show } = useToast()
  const [clips, setClips] = useState<Clip[]>([])
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState<ClipCategory | 'all'>('all')
  const [view, setView] = useState<'list' | 'add' | 'edit'>('list')
  const [editingClip, setEditingClip] = useState<Clip | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [form, setForm] = useState({ title: '', content: '', category: 'personal' as ClipCategory })

  useEffect(() => {
    loadClips().then(setClips)
  }, [])

  const filtered = useMemo(() => {
    let result = clips
    if (filterCategory !== 'all') result = result.filter((c) => c.category === filterCategory)
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (c) => c.title.toLowerCase().includes(q) || c.content.toLowerCase().includes(q)
      )
    }
    return [...result].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return b.updatedAt - a.updatedAt
    })
  }, [clips, search, filterCategory])

  async function handleSave() {
    if (!form.content.trim()) { show('Content is required', 'error'); return }
    const now = Date.now()
    let updated: Clip[]
    if (editingClip) {
      updated = clips.map((c) =>
        c.id === editingClip.id
          ? { ...c, title: form.title, content: form.content, category: form.category, updatedAt: now }
          : c
      )
    } else {
      const newClip: Clip = {
        id: generateId(),
        title: form.title || form.content.slice(0, 40),
        content: form.content,
        category: form.category,
        pinned: false,
        favorite: false,
        tags: [],
        createdAt: now,
        updatedAt: now,
        usageCount: 0,
      }
      updated = [newClip, ...clips]
    }
    await saveClips(updated)
    setClips(updated)
    setView('list')
    setEditingClip(null)
    setForm({ title: '', content: '', category: 'personal' })
    show(editingClip ? 'Clip updated' : 'Clip saved', 'success')
  }

  async function handleDelete(id: string) {
    const updated = clips.filter((c) => c.id !== id)
    await saveClips(updated)
    setClips(updated)
    setDeleteId(null)
    show('Deleted', 'info')
  }

  async function handleCopy(clip: Clip) {
    const ok = await copyToClipboard(clip.content)
    if (ok) {
      const updated = clips.map((c) =>
        c.id === clip.id ? { ...c, usageCount: c.usageCount + 1, updatedAt: Date.now() } : c
      )
      await saveClips(updated)
      setClips(updated)
      show('Copied!', 'success')
    } else {
      show('Copy failed', 'error')
    }
  }

  async function handleTogglePin(clip: Clip) {
    const updated = clips.map((c) => (c.id === clip.id ? { ...c, pinned: !c.pinned } : c))
    await saveClips(updated)
    setClips(updated)
  }

  function handleEdit(clip: Clip) {
    setEditingClip(clip)
    setForm({ title: clip.title, content: clip.content, category: clip.category })
    setView('edit')
  }

  async function exportClips() {
    const data = JSON.stringify(clips, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'clipvault-export.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function importClips(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text) as Clip[]
      if (!Array.isArray(data)) throw new Error('Invalid format')
      const merged = [...clips]
      for (const clip of data) {
        if (!merged.find((c) => c.id === clip.id)) merged.push(clip)
      }
      await saveClips(merged)
      setClips(merged)
      show(`Imported ${data.length} clips`, 'success')
    } catch {
      show('Import failed: invalid file', 'error')
    }
    e.target.value = ''
  }

  if (view === 'add' || view === 'edit') {
    return (
      <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 360, minHeight: 480 }}>
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
          <button
            onClick={() => { setView('list'); setEditingClip(null) }}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >←</button>
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {view === 'edit' ? 'Edit Clip' : 'New Clip'}
          </span>
        </div>
        <div className="p-4 space-y-3 flex-1">
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">Title (optional)</label>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full h-8 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]"
              placeholder="Clip title..."
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">Content *</label>
            <textarea
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              rows={6}
              className="w-full px-2.5 py-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)] resize-none"
              placeholder="Paste or type your content here..."
            />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ClipCategory }))}
              className="w-full h-8 px-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.icon} {c.label}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleSave}
            className="w-full h-9 text-sm font-medium rounded-lg bg-[var(--accent)] text-white hover:opacity-90 transition-opacity"
          >
            {view === 'edit' ? 'Update Clip' : 'Save Clip'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 360, minHeight: 480 }}>
      <div className="flex items-center gap-2 px-3 py-3 border-b border-[var(--border)]">
        <div
          className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold"
          style={{ background: 'var(--accent)' }}
        >C</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">ClipVault</span>
        <div className="ml-auto flex gap-1 items-center">
          <label className="cursor-pointer text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] px-1 py-1">
            Import
            <input type="file" accept=".json" onChange={importClips} className="hidden" />
          </label>
          <button
            onClick={exportClips}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] px-1 py-1"
          >Export</button>
          <button
            onClick={() => setView('add')}
            className="h-7 px-2.5 text-xs font-medium bg-[var(--accent)] text-white rounded-lg hover:opacity-90"
          >+ New</button>
        </div>
      </div>

      <div className="p-2 border-b border-[var(--border)] space-y-1.5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search clips..."
          className="w-full h-7 px-2.5 text-xs bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
        />
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          <button
            onClick={() => setFilterCategory('all')}
            className={`px-2 py-0.5 text-xs rounded-full whitespace-nowrap transition-colors ${
              filterCategory === 'all'
                ? 'bg-[var(--accent)] text-white'
                : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border)]'
            }`}
          >All</button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilterCategory(cat.id)}
              className={`px-2 py-0.5 text-xs rounded-full whitespace-nowrap transition-colors ${
                filterCategory === cat.id
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border)]'
              }`}
            >
              {cat.icon} {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <EmptyState
            title={search ? 'No clips found' : 'No clips yet'}
            description={search ? 'Try a different search term.' : "Click '+ New' to add your first clip."}
          />
        ) : (
          <div className="space-y-1.5">
            {filtered.map((clip) => (
              <div
                key={clip.id}
                className="group relative p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)]/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {clip.pinned && <span className="text-xs">📌</span>}
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">{clip.title}</p>
                      <span className="text-xs text-[var(--text-tertiary)] shrink-0">
                        {CATEGORIES.find((c) => c.id === clip.category)?.icon}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{clip.content}</p>
                  </div>
                  <div className="flex gap-0.5 shrink-0">
                    <button
                      onClick={() => handleCopy(clip)}
                      className="h-6 px-1.5 text-xs bg-[var(--accent)] text-white rounded hover:opacity-90 transition-opacity"
                    >Copy</button>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleTogglePin(clip)}
                    className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent)]"
                  >{clip.pinned ? 'Unpin' : 'Pin'}</button>
                  <button
                    onClick={() => handleEdit(clip)}
                    className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent)]"
                  >Edit</button>
                  <button
                    onClick={() => setDeleteId(clip.id)}
                    className="text-xs text-[var(--text-tertiary)] hover:text-red-500"
                  >Delete</button>
                  {clip.usageCount > 0 && (
                    <span className="ml-auto text-xs text-[var(--text-tertiary)]">
                      Used {clip.usageCount}×
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete clip"
        message="This will permanently delete the clip. Are you sure?"
        onConfirm={() => { if (deleteId) handleDelete(deleteId) }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
