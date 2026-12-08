import React, { useState, useEffect, useMemo } from 'react'
import { useToast } from '@bu/hooks'
import { storageGet, storageSet } from '@bu/storage'
import { copyToClipboard } from '@bu/utils'

const BLUE = '#2563EB'
const BM_KEY = 'bbx-bookmarks'
const COL_KEY = 'bbx-collections'

function generateId() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}` }

interface Bookmark { id: string; url: string; title: string; description: string; notes: string; collection: string; tags: string[]; favorite: boolean; createdAt: number }
interface Collection { id: string; name: string; color: string; createdAt: number }

function NInput({ label, value, onChange, placeholder, type='text', list }: { label: string; value: string; onChange: (v:string)=>void; placeholder?: string; type?: string; list?: string }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>{label}</div>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} list={list}
        style={{ width: '100%', height: 36, padding: '0 10px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827', boxSizing: 'border-box' }} />
    </div>
  )
}

export default function App() {
  const { show } = useToast()
  const [bookmarks, setBookmarksState] = useState<Bookmark[]>([])
  const [collections, setCollectionsState] = useState<Collection[]>([])
  const [search, setSearch] = useState('')
  const [filterCol, setFilterCol] = useState('')
  const [favOnly, setFavOnly] = useState(false)
  const [tab, setTab] = useState<'list'|'add'|'export'>('list')
  const [editing, setEditing] = useState<Bookmark|null>(null)
  const [form, setForm] = useState({ url:'', title:'', description:'', notes:'', collection:'', tags:'', favorite:false })
  const [activeTab2, setActiveTab2] = useState<{url:string;title:string}|null>(null)
  const [newCol, setNewCol] = useState('')

  useEffect(() => {
    storageGet<Bookmark[]>(BM_KEY).then((v) => setBookmarksState(v ?? []))
    storageGet<Collection[]>(COL_KEY).then((v) => setCollectionsState(v ?? []))
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => {
        if (t?.url && /^https?:/.test(t.url)) setActiveTab2({ url: t.url, title: t.title || t.url })
      })
    }
  }, [])

  function setBookmarks(bms: Bookmark[]) { setBookmarksState(bms); storageSet(BM_KEY, bms) }
  function setCollections(cols: Collection[]) { setCollectionsState(cols); storageSet(COL_KEY, cols) }

  const alreadySaved = useMemo(() => activeTab2 ? bookmarks.find((b) => b.url === activeTab2.url) : undefined, [activeTab2, bookmarks])
  const filtered = useMemo(() => {
    let r = bookmarks
    if (filterCol) r = r.filter((b) => b.collection === filterCol)
    if (favOnly) r = r.filter((b) => b.favorite)
    if (search) { const q = search.toLowerCase(); r = r.filter((b) => b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q)) }
    return r
  }, [bookmarks, filterCol, favOnly, search])

  function quickSave() {
    if (!activeTab2 || alreadySaved) return
    const bm: Bookmark = { id: generateId(), url: activeTab2.url, title: activeTab2.title, description: '', notes: '', collection: 'Uncategorized', tags: [], favorite: false, createdAt: Date.now() }
    setBookmarks([bm, ...bookmarks]); show('Saved!', 'success')
  }
  function quickRemove() { if (alreadySaved) { setBookmarks(bookmarks.filter((b) => b.id !== alreadySaved.id)); show('Removed', 'info') } }

  function handleSave() {
    if (!form.url.trim() || !form.title.trim()) { show('URL and title required', 'error'); return }
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
    if (editing) {
      setBookmarks(bookmarks.map((b) => b.id === editing.id ? { ...b, ...form, tags } : b))
      setEditing(null); setTab('list'); show('Updated', 'success')
    } else {
      if (bookmarks.find((b) => b.url === form.url.trim())) { show('Already saved', 'error'); return }
      const bm: Bookmark = { id: generateId(), url: form.url, title: form.title, description: form.description, notes: form.notes, collection: form.collection || 'Uncategorized', tags, favorite: form.favorite, createdAt: Date.now() }
      setBookmarks([bm, ...bookmarks]); setTab('list'); show('Saved!', 'success')
    }
    setForm({ url:'', title:'', description:'', notes:'', collection:'', tags:'', favorite:false })
  }

  function startEdit(bm: Bookmark) {
    setEditing(bm)
    setForm({ url: bm.url, title: bm.title, description: bm.description, notes: bm.notes, collection: bm.collection, tags: bm.tags.join(', '), favorite: bm.favorite })
    setTab('add')
  }

  function exportJSON() {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(bookmarks, null, 2)], { type: 'application/json' }))
    a.download = 'bookmarkbox.json'; a.click()
  }

  const TABS = [{ id: 'list', label: 'Bookmarks' }, { id: 'add', label: editing ? 'Edit' : 'Add' }, { id: 'export', label: 'Export' }] as const

  return (
    <div style={{ width: 400, minHeight: 500, background: '#fff', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '16px 16px 0', borderBottom: '1px solid #E8ECF4' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EBF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🔖</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>BookmarkBox</div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>{bookmarks.length} bookmarks saved</div>
            </div>
          </div>
        </div>
        {activeTab2 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', marginBottom: 12, background: '#F8FAFC', borderRadius: 8, border: '1px solid #E8ECF4' }}>
            <span style={{ fontSize: 14, color: alreadySaved ? '#F59E0B' : '#D1D5DB' }}>{alreadySaved ? '★' : '☆'}</span>
            <span style={{ flex: 1, fontSize: 11, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeTab2.title}</span>
            {alreadySaved ? (
              <button onClick={quickRemove} style={{ fontSize: 11, color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer' }}>Remove</button>
            ) : (
              <button onClick={quickSave} style={{ height: 26, padding: '0 10px', fontSize: 11, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>★ Save</button>
            )}
          </div>
        )}
        <div style={{ display: 'flex' }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => { setTab(t.id); if (t.id !== 'add') setEditing(null) }}
              style={{ flex: 1, height: 36, fontSize: 12, fontWeight: tab === t.id ? 600 : 400, color: tab === t.id ? BLUE : '#6B7280', background: 'none', border: 'none', cursor: 'pointer', borderBottom: tab === t.id ? `2px solid ${BLUE}` : '2px solid transparent' }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'list' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid #E8ECF4', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search bookmarks…"
              style={{ width: '100%', height: 34, padding: '0 12px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: 4, overflowX: 'auto', flexWrap: 'nowrap' }}>
              <button onClick={() => setFilterCol('')} style={{ height: 24, padding: '0 10px', fontSize: 11, fontWeight: !filterCol ? 600 : 400, border: `1px solid ${!filterCol ? BLUE : '#E8ECF4'}`, borderRadius: 12, background: !filterCol ? '#EBF3FF' : '#fff', color: !filterCol ? BLUE : '#6B7280', cursor: 'pointer', whiteSpace: 'nowrap' }}>All</button>
              {collections.map((c) => (
                <button key={c.id} onClick={() => setFilterCol(filterCol === c.name ? '' : c.name)}
                  style={{ height: 24, padding: '0 10px', fontSize: 11, border: `1px solid ${filterCol === c.name ? BLUE : '#E8ECF4'}`, borderRadius: 12, background: filterCol === c.name ? '#EBF3FF' : '#fff', color: filterCol === c.name ? BLUE : '#6B7280', cursor: 'pointer', whiteSpace: 'nowrap' }}>{c.name}</button>
              ))}
              <button onClick={() => setFavOnly(!favOnly)} style={{ marginLeft: 'auto', height: 24, padding: '0 10px', fontSize: 11, border: `1px solid ${favOnly ? '#F59E0B' : '#E8ECF4'}`, borderRadius: 12, background: favOnly ? '#FFFBEB' : '#fff', color: favOnly ? '#D97706' : '#6B7280', cursor: 'pointer', whiteSpace: 'nowrap' }}>★ Fav</button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#9CA3AF' }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🔖</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#6B7280' }}>{search ? 'No matches' : 'No bookmarks yet'}</div>
              </div>
            ) : filtered.map((b) => (
              <div key={b.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 12px', borderBottom: '1px solid #F3F4F6' }}>
                <span style={{ fontSize: 14, color: b.favorite ? '#F59E0B' : '#E5E7EB', marginTop: 1 }}>{b.favorite ? '★' : '☆'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <a href={b.url} target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 600, color: BLUE, textDecoration: 'none', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.title}</a>
                  <div style={{ fontSize: 11, color: '#9CA3AF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.url}</div>
                  {b.tags.length > 0 && <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>{b.tags.slice(0, 3).map((t) => <span key={t} style={{ fontSize: 10, background: '#EBF3FF', color: BLUE, borderRadius: 4, padding: '1px 5px' }}>{t}</span>)}</div>}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button onClick={() => copyToClipboard(b.url).then(() => show('Copied!', 'success'))} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: '#D1D5DB' }}>⎘</button>
                  <button onClick={() => startEdit(b)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: '#D1D5DB' }}>✏</button>
                  <button onClick={() => { setBookmarks(bookmarks.filter((x) => x.id !== b.id)); show('Deleted', 'info') }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: '#FCA5A5' }}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'add' && (
        <div style={{ flex: 1, padding: 14, overflowY: 'auto' }}>
          <NInput label="URL *" value={form.url} onChange={(v) => setForm({ ...form, url: v })} placeholder="https://..." />
          <NInput label="Title *" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="Page title" />
          <NInput label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} placeholder="Optional" />
          <NInput label="Collection" value={form.collection} onChange={(v) => setForm({ ...form, collection: v })} placeholder="Uncategorized" list="col-list" />
          <datalist id="col-list">{collections.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          <NInput label="Tags (comma separated)" value={form.tags} onChange={(v) => setForm({ ...form, tags: v })} placeholder="react, tools" />
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="fav" checked={form.favorite} onChange={(e) => setForm({ ...form, favorite: e.target.checked })} />
            <label htmlFor="fav" style={{ fontSize: 13, color: '#374151' }}>Mark as favorite</label>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleSave} style={{ flex: 1, height: 40, fontSize: 13, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer' }}>{editing ? 'Update' : 'Save Bookmark'}</button>
            <button onClick={() => { setEditing(null); setForm({ url:'', title:'', description:'', notes:'', collection:'', tags:'', favorite:false }); setTab('list') }}
              style={{ flex: 1, height: 40, fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 9, background: '#fff', cursor: 'pointer', color: '#374151' }}>Cancel</button>
          </div>
          <div style={{ marginTop: 20, borderTop: '1px solid #E8ECF4', paddingTop: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 8 }}>Collections</div>
            {collections.map((c) => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px', borderRadius: 7, background: '#F8FAFC', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: c.color }} />
                  <span style={{ fontSize: 12, color: '#374151' }}>{c.name}</span>
                  <span style={{ fontSize: 11, color: '#9CA3AF' }}>({bookmarks.filter((b) => b.collection === c.name).length})</span>
                </div>
                <button onClick={() => setCollections(collections.filter((x) => x.id !== c.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#FCA5A5' }}>✕</button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <input value={newCol} onChange={(e) => setNewCol(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && newCol.trim()) { setCollections([...collections, { id: generateId(), name: newCol.trim(), color: `hsl(${Math.random()*360},70%,50%)`, createdAt: Date.now() }]); setNewCol('') } }}
                placeholder="New collection…" style={{ flex: 1, height: 32, padding: '0 10px', fontSize: 12, border: '1.5px solid #E8ECF4', borderRadius: 7, background: '#F8FAFC', outline: 'none', color: '#111827' }} />
              <button onClick={() => { if (newCol.trim()) { setCollections([...collections, { id: generateId(), name: newCol.trim(), color: `hsl(${Math.random()*360},70%,50%)`, createdAt: Date.now() }]); setNewCol('') } }}
                style={{ height: 32, padding: '0 12px', fontSize: 12, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 7, cursor: 'pointer' }}>Add</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'export' && (
        <div style={{ flex: 1, padding: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button onClick={exportJSON} style={{ height: 40, fontSize: 13, fontWeight: 600, border: `1.5px solid ${BLUE}`, borderRadius: 9, background: '#fff', color: BLUE, cursor: 'pointer' }}>↓ Export JSON</button>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 40, fontSize: 13, fontWeight: 600, border: '1.5px solid #E8ECF4', borderRadius: 9, background: '#fff', color: '#374151', cursor: 'pointer' }}>
              ↑ Import JSON
              <input type="file" accept=".json" style={{ display: 'none' }} onChange={async (e) => {
                const file = e.target.files?.[0]; if (!file) return
                try { const data = JSON.parse(await file.text()) as Bookmark[]; const merged = [...bookmarks]; for (const b of data) { if (!merged.find((x) => x.url === b.url)) merged.push(b) }; setBookmarks(merged); show(`Imported ${data.length} bookmarks`, 'success') }
                catch { show('Invalid file', 'error') }
              }} />
            </label>
            <div style={{ background: '#F0F7FF', border: '1px solid #BFDBFE', borderRadius: 10, padding: 12, fontSize: 12, color: '#1E40AF', lineHeight: 1.6 }}>
              BookmarkBox stores bookmarks locally in this browser. Export regularly to back up your data.
            </div>
          </div>
        </div>
      )}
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
