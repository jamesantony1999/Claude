export class ChromeStorage<T extends Record<string, unknown>> {
  constructor(private readonly prefix: string) {}

  async get<K extends keyof T>(key: K): Promise<T[K] | undefined> {
    if (typeof chrome === 'undefined' || !chrome.storage) return undefined
    const storageKey = `${this.prefix}:${String(key)}`
    const result = await chrome.storage.local.get(storageKey)
    return result[storageKey] as T[K] | undefined
  }

  async set<K extends keyof T>(key: K, value: T[K]): Promise<void> {
    if (typeof chrome === 'undefined' || !chrome.storage) return
    const storageKey = `${this.prefix}:${String(key)}`
    await chrome.storage.local.set({ [storageKey]: value })
  }

  async remove<K extends keyof T>(key: K): Promise<void> {
    if (typeof chrome === 'undefined' || !chrome.storage) return
    const storageKey = `${this.prefix}:${String(key)}`
    await chrome.storage.local.remove(storageKey)
  }

  async getAll(): Promise<Partial<T>> {
    if (typeof chrome === 'undefined' || !chrome.storage) return {}
    const all = await chrome.storage.local.get(null)
    const prefixWithColon = `${this.prefix}:`
    const result: Partial<T> = {}
    for (const [k, v] of Object.entries(all)) {
      if (k.startsWith(prefixWithColon)) {
        const key = k.slice(prefixWithColon.length) as keyof T
        result[key] = v as T[keyof T]
      }
    }
    return result
  }
}
