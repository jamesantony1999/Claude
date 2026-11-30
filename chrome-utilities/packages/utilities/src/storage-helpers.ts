export async function chromeStorageGet<T>(
  key: string,
  defaultValue: T
): Promise<T> {
  if (typeof chrome === 'undefined' || !chrome.storage) return defaultValue
  const result = await chrome.storage.local.get(key)
  return key in result ? (result[key] as T) : defaultValue
}

export async function chromeStorageSet<T>(
  key: string,
  value: T
): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [key]: value })
}

export async function chromeStorageRemove(key: string): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.remove(key)
}

export async function chromeStorageClear(): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.clear()
}
