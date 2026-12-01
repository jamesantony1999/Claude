export async function storageGet<T>(key: string): Promise<T | undefined> {
  if (typeof chrome === 'undefined' || !chrome.storage) return undefined
  const r = await chrome.storage.local.get(key)
  return r[key] as T | undefined
}

export async function storageSet(key: string, value: unknown): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [key]: value })
}

export async function storageRemove(key: string): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.remove(key)
}

export async function storageClear(): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.clear()
}

export class TypedStorage<T> {
  constructor(private key: string, private defaults: T) {}

  async get(): Promise<T> {
    const val = await storageGet<T>(this.key)
    return val ?? this.defaults
  }

  async set(val: T): Promise<void> {
    await storageSet(this.key, val)
  }

  async update(partial: Partial<T>): Promise<T> {
    const current = await this.get()
    const updated = { ...current, ...partial }
    await this.set(updated)
    return updated
  }
}
