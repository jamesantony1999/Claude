import { defineBackground } from 'wxt/sandbox'
import type { Measurement } from '../src/history'

const HISTORY_KEY = 'pxr-history'
const MAX_HISTORY = 50

function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'pixelruler-save-measurement') return undefined

    ;(async () => {
      const r = await chrome.storage.local.get(HISTORY_KEY)
      const history = (r[HISTORY_KEY] as Measurement[]) ?? []
      const measurement: Measurement = { ...message.data, id: generateId(), timestamp: Date.now() }
      const updated = [measurement, ...history].slice(0, MAX_HISTORY)
      await chrome.storage.local.set({ [HISTORY_KEY]: updated })
      sendResponse({ ok: true })
    })()

    return true
  })
})
