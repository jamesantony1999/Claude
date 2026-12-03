import { defineBackground } from 'wxt/sandbox'

const EMULATION_STATE_KEY = 'responsivecheck-emulation'
const PROTOCOL_VERSION = '1.3'

interface StartEmulationMessage {
  type: 'rc-start-emulation'
  tabId: number
  width: number
  height: number
  deviceScaleFactor: number
  mobile: boolean
  userAgent?: string
  presetName: string
}

interface StopEmulationMessage {
  type: 'rc-stop-emulation'
  tabId: number
}

type IncomingMessage = StartEmulationMessage | StopEmulationMessage

async function setEmulationState(state: {
  active: boolean
  tabId: number | null
  width: number
  height: number
  deviceScaleFactor: number
  mobile: boolean
  presetName: string
}) {
  await chrome.storage.local.set({ [EMULATION_STATE_KEY]: state })
}

async function detachSafely(tabId: number) {
  try {
    await chrome.debugger.sendCommand({ tabId }, 'Emulation.clearDeviceMetricsOverride')
    await chrome.debugger.sendCommand({ tabId }, 'Emulation.setTouchEmulationEnabled', { enabled: false })
    await chrome.debugger.sendCommand({ tabId }, 'Network.setUserAgentOverride', { userAgent: '' })
  } catch {
    // Tab may already be gone or debugger already detached — nothing to clean up.
  }
  try {
    await chrome.debugger.detach({ tabId })
  } catch {
    // Already detached.
  }
}

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((message: IncomingMessage, _sender, sendResponse) => {
    if (message?.type === 'rc-start-emulation') {
      ;(async () => {
        const { tabId, width, height, deviceScaleFactor, mobile, userAgent, presetName } = message
        try {
          await chrome.debugger.attach({ tabId }, PROTOCOL_VERSION)
          await chrome.debugger.sendCommand({ tabId }, 'Emulation.setDeviceMetricsOverride', {
            width,
            height,
            deviceScaleFactor,
            mobile,
          })
          await chrome.debugger.sendCommand({ tabId }, 'Emulation.setTouchEmulationEnabled', {
            enabled: mobile,
            configuration: mobile ? 'mobile' : 'desktop',
          })
          if (userAgent) {
            await chrome.debugger.sendCommand({ tabId }, 'Network.setUserAgentOverride', {
              userAgent,
              platform: mobile ? 'Android' : undefined,
            })
          }
          await chrome.tabs.reload(tabId)
          await setEmulationState({ active: true, tabId, width, height, deviceScaleFactor, mobile, presetName })
          sendResponse({ ok: true })
        } catch (err) {
          await detachSafely(tabId)
          await setEmulationState({ active: false, tabId: null, width, height, deviceScaleFactor, mobile: false, presetName: '' })
          sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) })
        }
      })()
      return true
    }

    if (message?.type === 'rc-stop-emulation') {
      ;(async () => {
        await detachSafely(message.tabId)
        await chrome.tabs.reload(message.tabId).catch(() => {})
        await setEmulationState({ active: false, tabId: null, width: 0, height: 0, deviceScaleFactor: 1, mobile: false, presetName: '' })
        sendResponse({ ok: true })
      })()
      return true
    }

    return undefined
  })

  // If the user manually dismisses the "extension is debugging this browser"
  // banner, or the tab gets closed, the emulation state we persisted would
  // otherwise go stale and the popup would wrongly claim emulation is active.
  chrome.debugger.onDetach.addListener(async (source) => {
    const result = await chrome.storage.local.get(EMULATION_STATE_KEY)
    const state = result[EMULATION_STATE_KEY] as { active: boolean; tabId: number | null } | undefined
    if (state?.active && state.tabId === source.tabId) {
      await setEmulationState({ active: false, tabId: null, width: 0, height: 0, deviceScaleFactor: 1, mobile: false, presetName: '' })
    }
  })

  chrome.tabs.onRemoved.addListener(async (tabId) => {
    const result = await chrome.storage.local.get(EMULATION_STATE_KEY)
    const state = result[EMULATION_STATE_KEY] as { active: boolean; tabId: number | null } | undefined
    if (state?.active && state.tabId === tabId) {
      await setEmulationState({ active: false, tabId: null, width: 0, height: 0, deviceScaleFactor: 1, mobile: false, presetName: '' })
    }
  })
})
