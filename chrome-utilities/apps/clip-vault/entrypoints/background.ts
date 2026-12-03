import type { Clip, ClipVaultSettings } from '../src/types'
import { DEFAULT_SETTINGS } from '../src/types'

const CLIPS_KEY = 'clipvault-clips'
const SETTINGS_KEY = 'clipvault-settings'

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function hostOf(url: string): string {
  try { return new URL(url).host } catch { return '' }
}

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'clipvault-auto-copy') return

    ;(async () => {
      const settingsResult = await chrome.storage.local.get(SETTINGS_KEY)
      const settings: ClipVaultSettings = (settingsResult[SETTINGS_KEY] as ClipVaultSettings) ?? DEFAULT_SETTINGS

      if (!settings.autoCapture || settings.paused) {
        sendResponse({ ok: false, reason: 'disabled' })
        return
      }

      const host = hostOf(message.sourceUrl ?? '')
      if (host && settings.excludedHosts.includes(host)) {
        sendResponse({ ok: false, reason: 'excluded' })
        return
      }

      const text: string = (message.text ?? '').toString()
      if (!text.trim()) {
        sendResponse({ ok: false, reason: 'empty' })
        return
      }

      const clipsResult = await chrome.storage.local.get(CLIPS_KEY)
      const clips: Clip[] = (clipsResult[CLIPS_KEY] as Clip[]) ?? []

      const mostRecent = clips[0]
      if (mostRecent && mostRecent.content === text && Date.now() - mostRecent.updatedAt < 5000) {
        sendResponse({ ok: false, reason: 'duplicate' })
        return
      }

      const now = Date.now()
      const newClip: Clip = {
        id: generateId(),
        title: message.sourceTitle || text.slice(0, 40),
        content: text,
        category: 'notes',
        pinned: false,
        favorite: false,
        tags: [],
        createdAt: now,
        updatedAt: now,
        usageCount: 0,
        source: 'auto',
      }

      await chrome.storage.local.set({ [CLIPS_KEY]: [newClip, ...clips].slice(0, 500) })
      sendResponse({ ok: true })
    })()

    return true
  })
})
