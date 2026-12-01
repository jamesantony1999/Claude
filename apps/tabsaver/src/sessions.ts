export interface SavedTab {
  url: string
  title: string
  favIconUrl?: string
  pinned: boolean
}

export interface SavedWindow {
  id: string
  tabs: SavedTab[]
}

export interface Session {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  windows: SavedWindow[]
  tabCount: number
  note: string
}

export function createSession(name: string, windows: SavedWindow[]): Session {
  const now = Date.now()
  return {
    id: now.toString(36) + Math.random().toString(36).slice(2, 6),
    name: name.trim() || `Session ${new Date(now).toLocaleString()}`,
    createdAt: now,
    updatedAt: now,
    windows,
    tabCount: windows.reduce((n, w) => n + w.tabs.length, 0),
    note: '',
  }
}

export function searchSessions(query: string, sessions: Session[]): Session[] {
  if (!query.trim()) return sessions
  const q = query.toLowerCase()
  return sessions.filter((s) =>
    s.name.toLowerCase().includes(q) ||
    s.note.toLowerCase().includes(q) ||
    s.windows.some((w) => w.tabs.some((t) => t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q)))
  )
}

export function exportSessionsJSON(sessions: Session[]): string {
  return JSON.stringify({ version: 1, sessions, exportedAt: Date.now() }, null, 2)
}

export function importSessionsJSON(json: string): Session[] | null {
  try {
    const data = JSON.parse(json)
    if (!Array.isArray(data.sessions)) return null
    return data.sessions.filter((s: unknown) => {
      if (typeof s !== 'object' || s === null) return false
      const sess = s as Record<string, unknown>
      return typeof sess.id === 'string' && typeof sess.name === 'string' && Array.isArray(sess.windows)
    })
  } catch {
    return null
  }
}

export function getTotalTabs(sessions: Session[]): number {
  return sessions.reduce((n, s) => n + s.tabCount, 0)
}
