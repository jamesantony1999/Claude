import type { Bookmark, Collection } from './types'

export function createBookmark(url: string, title: string, collection = 'Uncategorized'): Bookmark {
  const now = Date.now()
  return { id: now.toString(36) + Math.random().toString(36).slice(2, 6), url, title, description: '', notes: '', collection, tags: [], favorite: false, createdAt: now, updatedAt: now }
}

export function isDuplicate(url: string, existing: Bookmark[]): boolean {
  try {
    const normalized = new URL(url).href
    return existing.some((b) => { try { return new URL(b.url).href === normalized } catch { return b.url === url } })
  } catch {
    return existing.some((b) => b.url === url)
  }
}

export function searchBookmarks(query: string, bookmarks: Bookmark[], filter?: { collection?: string; tag?: string; favoritesOnly?: boolean }): Bookmark[] {
  const q = query.toLowerCase()
  return bookmarks.filter((b) => {
    if (filter?.collection && b.collection !== filter.collection) return false
    if (filter?.tag && !b.tags.includes(filter.tag)) return false
    if (filter?.favoritesOnly && !b.favorite) return false
    if (!q) return true
    return b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q) || b.description.toLowerCase().includes(q) || b.tags.some((t) => t.toLowerCase().includes(q))
  })
}

export function exportToJSON(bookmarks: Bookmark[], collections: Collection[]): string {
  return JSON.stringify({ version: 1, bookmarks, collections, exportedAt: Date.now() }, null, 2)
}

export function importFromJSON(json: string): { bookmarks: Bookmark[]; collections: Collection[] } | null {
  try {
    const data = JSON.parse(json)
    if (!Array.isArray(data.bookmarks)) return null
    const bookmarks: Bookmark[] = data.bookmarks.filter((b: unknown) => {
      if (typeof b !== 'object' || b === null) return false
      const bm = b as Record<string, unknown>
      return typeof bm.url === 'string' && typeof bm.title === 'string'
    }).map((b: Partial<Bookmark>) => ({ id: b.id ?? Date.now().toString(36), url: b.url ?? '', title: b.title ?? '', description: b.description ?? '', notes: b.notes ?? '', collection: b.collection ?? 'Uncategorized', tags: Array.isArray(b.tags) ? b.tags : [], favorite: b.favorite ?? false, createdAt: b.createdAt ?? Date.now(), updatedAt: b.updatedAt ?? Date.now() }))
    const collections: Collection[] = Array.isArray(data.collections) ? data.collections : []
    return { bookmarks, collections }
  } catch {
    return null
  }
}

export function exportToHTML(bookmarks: Bookmark[]): string {
  const items = bookmarks.map((b) => `  <DT><A HREF="${b.url.replace(/"/g, '&quot;')}" ADD_DATE="${Math.floor(b.createdAt / 1000)}">${b.title.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</A>`).join('\n')
  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<!-- BookmarkBox Export -->\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>Bookmarks</H1>\n<DL><p>\n${items}\n</DL><p>`
}

export function getAllTags(bookmarks: Bookmark[]): string[] {
  return [...new Set(bookmarks.flatMap((b) => b.tags))].sort()
}
