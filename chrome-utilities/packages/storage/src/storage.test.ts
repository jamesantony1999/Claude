import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ChromeStorage } from './chrome-storage'

// Mock chrome.storage
const mockStorage: Record<string, unknown> = {}
const chromeMock = {
  storage: {
    local: {
      get: vi.fn(async (key: string) => ({ [key]: mockStorage[key] })),
      set: vi.fn(async (items: Record<string, unknown>) => { Object.assign(mockStorage, items) }),
      remove: vi.fn(async (key: string) => { delete mockStorage[key] }),
    },
  },
}

vi.stubGlobal('chrome', chromeMock)

describe('ChromeStorage', () => {
  let storage: ChromeStorage<{ name: string; count: number }>

  beforeEach(() => {
    storage = new ChromeStorage('test')
    Object.keys(mockStorage).forEach((k) => delete mockStorage[k])
    vi.clearAllMocks()
    chromeMock.storage.local.get.mockImplementation(async (key: string) => ({ [key]: mockStorage[key] }))
    chromeMock.storage.local.set.mockImplementation(async (items: Record<string, unknown>) => { Object.assign(mockStorage, items) })
  })

  it('stores and retrieves a value', async () => {
    await storage.set('name', 'Alice')
    const val = await storage.get('name')
    expect(val).toBe('Alice')
  })

  it('returns undefined for missing keys', async () => {
    const val = await storage.get('name')
    expect(val).toBeUndefined()
  })

  it('removes a value', async () => {
    mockStorage['test:name'] = 'Bob'
    await storage.remove('name')
    expect(chromeMock.storage.local.remove).toHaveBeenCalledWith('test:name')
  })
})
