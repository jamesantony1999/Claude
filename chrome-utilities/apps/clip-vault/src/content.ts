// Content script: saves text the user copies to ClipVault storage
const STORAGE_KEY = 'clipvault-clips'
const SETTINGS_KEY = 'clipvault-settings'

interface Clip {
  id: string; title: string; content: string; category: string;
  pinned: boolean; favorite: boolean; tags: string[];
  createdAt: number; updatedAt: number; usageCount: number; source: 'manual' | 'auto'
}
interface Settings { autoCapture: boolean; paused: boolean; excludedHosts: string[] }

function genId() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}` }

async function saveClip(text: string) {
  try {
    const r = await chrome.storage.local.get(SETTINGS_KEY)
    const settings = (r[SETTINGS_KEY] as Settings) ?? { autoCapture: false, paused: false, excludedHosts: [] }
    if (!settings.autoCapture || settings.paused) return
    if (settings.excludedHosts?.some((h: string) => location.host.includes(h))) return
    if (!text || text.length < 3) return

    const r2 = await chrome.storage.local.get(STORAGE_KEY)
    const clips: Clip[] = (r2[STORAGE_KEY] as Clip[]) ?? []
    if (clips.slice(0, 50).some((c) => c.content === text)) return

    const clip: Clip = {
      id: genId(),
      title: text.slice(0, 50) + (text.length > 50 ? '…' : ''),
      content: text,
      category: 'notes',
      pinned: false,
      favorite: false,
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      usageCount: 0,
      source: 'auto',
    }
    await chrome.storage.local.set({ [STORAGE_KEY]: [clip, ...clips].slice(0, 500) })
  } catch {}
}

document.addEventListener('copy', () => {
  // slight delay so selection is still available
  setTimeout(() => {
    const text = window.getSelection()?.toString().trim() ?? ''
    if (text) saveClip(text)
  }, 50)
})
