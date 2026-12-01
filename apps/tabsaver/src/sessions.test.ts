import { describe, it, expect } from 'vitest'
import { createSession, searchSessions, exportSessionsJSON, importSessionsJSON, getTotalTabs } from './sessions'
import type { SavedWindow } from './sessions'

const win1: SavedWindow = { id: 'w1', tabs: [{ url: 'https://github.com', title: 'GitHub', pinned: false }, { url: 'https://example.com', title: 'Example', pinned: false }] }
const win2: SavedWindow = { id: 'w2', tabs: [{ url: 'https://docs.example.com', title: 'Docs', pinned: true }] }

describe('createSession', () => {
  it('creates with correct tab count', () => {
    const s = createSession('Work', [win1, win2])
    expect(s.tabCount).toBe(3)
    expect(s.name).toBe('Work')
  })

  it('uses fallback name when empty', () => {
    const s = createSession('', [win1])
    expect(s.name).toBeTruthy()
  })
})

describe('searchSessions', () => {
  const sessions = [createSession('Work', [win1]), createSession('Research', [win2])]

  it('finds by name', () => {
    expect(searchSessions('work', sessions).length).toBe(1)
  })

  it('finds by tab URL', () => {
    expect(searchSessions('github', sessions).length).toBe(1)
  })

  it('returns all with empty query', () => {
    expect(searchSessions('', sessions).length).toBe(2)
  })
})

describe('export/import', () => {
  it('round-trips correctly', () => {
    const sessions = [createSession('S1', [win1])]
    const json = exportSessionsJSON(sessions)
    const imported = importSessionsJSON(json)
    expect(imported).not.toBeNull()
    expect(imported!.length).toBe(1)
    expect(imported![0].name).toBe('S1')
  })

  it('returns null for invalid JSON', () => {
    expect(importSessionsJSON('bad')).toBeNull()
  })

  it('returns null for missing sessions array', () => {
    expect(importSessionsJSON('{"version":1}')).toBeNull()
  })
})

describe('getTotalTabs', () => {
  it('sums all tabs', () => {
    const sessions = [createSession('A', [win1]), createSession('B', [win2])]
    expect(getTotalTabs(sessions)).toBe(3)
  })
})
