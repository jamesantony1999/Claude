import React, { useState, useEffect, useMemo } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, Input, Textarea, SearchInput, EmptyState, Badge, ConfirmDialog, Modal, Toggle } from '@bu/ui'
import { storageGet, storageSet } from '@bu/storage'
import { copyToClipboard, downloadText, generateId } from '@bu/utils'
import { createBookmark, isDuplicate, searchBookmarks, exportToJSON, importFromJSON, exportToHTML, getAllTags } from './bookmarks'
import type { Bookmark, Collection } from './types'

const BM_KEY = 'bbx-bookmarks'
const COL_KEY = 'bbx-collections'

function AppInner() {
  const { show } = useToast()
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [search, setSearch] = useState('')
  const [filterCol, setFilterCol] = useState('')
  const [filterTag, setFilterTag] = useState('')
  const [favOnly, setFavOnly] = useState(false)
  const [tab, setTab] = useState<'list' | 'add' | 'collections' | 'export'>('list')
  const [editing, setEditing] = useState<Bookmark | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [form, setForm] = useState({ url: '', title: '', description: '', notes: '', collection: '', tags: '', favorite: false })
  const [activeTab, setActiveTab] = useState<{ url: string; title: string } | null>(null)
  const [quickSaving, setQuickSaving] = useState(false)

  useEffect(() => {
    storageGet<Bookmark[]>(BM_KEY).then((b) => b && setBookmarks(b))
    storageGet<Collection[]>(COL_KEY).then((c) => c && setCollections(c))

    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => {
        if (t?.url && /^https?:/.test(t.url)) setActiveTab({ url: t.url, title: t.title || t.url })
      })
    }
  }, [])

  const saveBookmarks = async (bms: Bookmark[]) => { setBookmarks(bms); await storageSet(BM_KEY, bms) }
  const saveCollections = async (cols: Collection[]) => { setCollections(cols); await storageSet(COL_KEY, cols) }

  const allTags = useMemo(() => getAllTags(bookmarks), [bookmarks])
  const filtered = useMemo(() => searchBookmarks(search, bookmarks, { collection: filterCol || undefined, tag: filterTag || undefined, favoritesOnly: favOnly || undefined }), [search, bookmarks, filterCol, filterTag, favOnly])

  const activeTabBookmark = useMemo(
    () => (activeTab ? bookmarks.find((b) => isDuplicate(activeTab.url, [b])) : undefined),
    [activeTab, bookmarks]
  )

  async function quickSaveCurrentTab() {
    if (!activeTab) return
    setQuickSaving(true)
    try {
      const bm: Bookmark = createBookmark(activeTab.url, activeTab.title)
      await saveBookmarks([bm, ...bookmarks])
      show('Saved ✓', 'success')
    } finally {
      setQuickSaving(false)
    }
  }

  async function quickRemoveCurrentTab() {
    if (!activeTabBookmark) return
    await saveBookmarks(bookmarks.filter((b) => b.id !== activeTabBookmark.id))
    show('Removed', 'info')
  }

  const handleSave = async () => {
    if (!form.url.trim() || !form.title.trim()) { show('URL and title required', 'error'); return }
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
    if (editing) {
      const updated = bookmarks.map((b) => b.id === editing.id ? { ...b, ...form, tags, updatedAt: Date.now() } : b)
      await saveBookmarks(updated); setEditing(null); setTab('list')
      show('Bookmark updated', 'success')
    } else {
      if (isDuplicate(form.url, bookmarks)) { show('This URL is already saved', 'error'); return }
      const bm: Bookmark = { ...createBookmark(form.url, form.title, form.collection || 'Uncategorized'), description: form.description, notes: form.notes, tags, favorite: form.favorite }
      await saveBookmarks([bm, ...bookmarks]); setTab('list')
      show('Bookmark saved!', 'success')
    }
    setForm({ url: '', title: '', description: '', notes: '', collection: '', tags: '', favorite: false })
  }

  const handleDelete = async (id: string) => {
    await saveBookmarks(bookmarks.filter((b) => b.id !== id))
    show('Deleted', 'info')
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const text = await file.text()
    const result = importFromJSON(text)
    if (!result) { show('Invalid import file', 'error'); return }
    const merged = [...bookmarks]
    for (const b of result.bookmarks) { if (!isDuplicate(b.url, merged)) merged.push(b) }
    await saveBookmarks(merged)
    show(`Imported ${result.bookmarks.length} bookmarks`, 'success')
  }

  const startEdit = (bm: Bookmark) => {
    setEditing(bm)
    setForm({ url: bm.url, title: bm.title, description: bm.description, notes: bm.notes, collection: bm.collection, tags: bm.tags.join(', '), favorite: bm.favorite })
    setTab('add')
  }

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 500 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>B</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">BookmarkBox</span>
        <span className="ml-auto text-xs text-[var(--text-tertiary)]">{bookmarks.length} bookmarks</span>
      </div>

      {activeTab && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
          <span className={`text-lg leading-none ${activeTabBookmark ? 'text-amber-400' : 'text-[var(--text-tertiary)]'}`}>
            {activeTabBookmark ? '★' : '☆'}
          </span>
          <p className="text-xs text-[var(--text-primary)] truncate flex-1">{activeTab.title}</p>
          {activeTabBookmark ? (
            <>
              <button onClick={() => startEdit(activeTabBookmark)} className="text-xs text-[var(--accent)] hover:underline shrink-0">Edit</button>
              <button onClick={quickRemoveCurrentTab} className="text-xs text-red-500 hover:underline shrink-0">Remove</button>
            </>
          ) : (
            <Button size="sm" onClick={quickSaveCurrentTab} loading={quickSaving} className="shrink-0">
              ★ Save this page
            </Button>
          )}
        </div>
      )}

      <div className="flex border-b border-[var(--border)]">
        {(['list', 'add', 'collections', 'export'] as const).map((t) => (
          <button key={t} onClick={() => { setTab(t); if (t !== 'add') setEditing(null) }}
            className={`flex-1 py-2 text-xs font-medium border-b-2 transition-colors capitalize ${tab === t ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)]'}`}>
            {t === 'add' ? (editing ? 'Edit' : 'Add Other') : t}
          </button>
        ))}
      </div>

      {tab === 'list' && (
        <div className="flex flex-col">
          <div className="p-2 space-y-1.5 border-b border-[var(--border)]">
            <SearchInput value={search} onChange={setSearch} placeholder="Search bookmarks..." />
            <div className="flex gap-1 overflow-x-auto">
              <button onClick={() => setFilterCol('')} className={`px-2 py-0.5 text-xs rounded-full border ${!filterCol ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-secondary)]'}`}>All</button>
              {collections.map((c) => (
                <button key={c.id} onClick={() => setFilterCol(filterCol === c.name ? '' : c.name)}
                  className={`px-2 py-0.5 text-xs rounded-full border whitespace-nowrap ${filterCol === c.name ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-secondary)]'}`}>{c.name}</button>
              ))}
              <label className="flex items-center gap-1 ml-auto cursor-pointer">
                <Toggle checked={favOnly} onChange={setFavOnly} />
                <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">★ only</span>
              </label>
            </div>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: 360 }}>
            {filtered.length === 0 ? (
              <EmptyState icon="🔖" title="No bookmarks" description="Add your first bookmark!" action={<Button size="sm" onClick={() => setTab('add')}>Add Bookmark</Button>} />
            ) : filtered.map((b) => (
              <div key={b.id} className="flex items-start gap-2 p-2 border-b border-[var(--border)] hover:bg-[var(--bg-secondary)] group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    {b.favorite && <span className="text-amber-400 text-xs">★</span>}
                    <a href={b.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-[var(--accent)] hover:underline truncate block">{b.title}</a>
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)] truncate">{b.url}</p>
                  {b.tags.length > 0 && <div className="flex gap-1 mt-0.5 flex-wrap">{b.tags.slice(0, 3).map((t) => <Badge key={t} variant="default">{t}</Badge>)}</div>}
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => copyToClipboard(b.url).then(() => show('Copied!', 'success'))} className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">📋</button>
                  <button onClick={() => startEdit(b)} className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">✏️</button>
                  <button onClick={() => setDeleteId(b.id)} className="text-xs text-[var(--text-tertiary)] hover:text-red-500">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'add' && (
        <div className="p-3 space-y-2 overflow-y-auto" style={{ maxHeight: 440 }}>
          <Input label="URL *" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
          <Input label="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Page title" />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
          <Input label="Collection" value={form.collection} onChange={(e) => setForm({ ...form, collection: e.target.value })} placeholder="Uncategorized" list="collections-datalist" />
          <datalist id="collections-datalist">{collections.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          <Input label="Tags (comma-separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="react, tools, design" />
          <Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} placeholder="Private notes..." />
          <Toggle checked={form.favorite} onChange={(v) => setForm({ ...form, favorite: v })} label="Mark as favorite" />
          <div className="flex gap-2 pt-1">
            <Button onClick={handleSave} className="flex-1">{editing ? 'Update' : 'Save Bookmark'}</Button>
            <Button variant="secondary" onClick={() => { setEditing(null); setForm({ url: '', title: '', description: '', notes: '', collection: '', tags: '', favorite: false }); setTab('list') }}>Cancel</Button>
          </div>
        </div>
      )}

      {tab === 'collections' && (
        <div className="p-3 space-y-2">
          {collections.length === 0 ? <EmptyState icon="📁" title="No collections" description="Create a collection to organize your bookmarks." /> : (
            collections.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-2 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: c.color }} />
                  <span className="text-sm text-[var(--text-primary)]">{c.name}</span>
                  <span className="text-xs text-[var(--text-tertiary)]">({bookmarks.filter((b) => b.collection === c.name).length})</span>
                </div>
                <button onClick={() => saveCollections(collections.filter((x) => x.id !== c.id))} className="text-xs text-red-500">Remove</button>
              </div>
            ))
          )}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const name = (e.currentTarget.elements[0] as HTMLInputElement).value.trim(); if (!name) return; saveCollections([...collections, { id: generateId(), name, color: `hsl(${Math.random()*360},70%,50%)`, createdAt: Date.now() }]); (e.currentTarget.elements[0] as HTMLInputElement).value = '' }}>
            <input placeholder="New collection name" className="flex-1 h-8 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]" />
            <Button size="sm" type="submit">Add</Button>
          </form>
        </div>
      )}

      {tab === 'export' && (
        <div className="p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" onClick={() => downloadText(exportToJSON(bookmarks, collections), 'bookmarkbox-backup.json', 'application/json')}>Export JSON</Button>
            <Button size="sm" variant="secondary" onClick={() => downloadText(exportToHTML(bookmarks), 'bookmarkbox.html', 'text/html')}>Export HTML</Button>
          </div>
          <div className="p-2 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg">
            <p className="text-xs text-[var(--text-secondary)] mb-2">Import from JSON backup</p>
            <input type="file" accept=".json" onChange={handleImport} className="text-xs text-[var(--text-primary)]" />
          </div>
          <p className="text-xs text-[var(--text-secondary)] p-2 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)]">BookmarkBox stores your bookmarks locally in this browser. This is separate from Chrome's native bookmarks and does not modify them.</p>
        </div>
      )}

      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteId && handleDelete(deleteId)} title="Delete Bookmark" message="Remove this bookmark? This cannot be undone." confirmLabel="Delete" danger />
    </div>
  )
}

export default function App() { return <ToastProvider><AppInner /></ToastProvider> }
