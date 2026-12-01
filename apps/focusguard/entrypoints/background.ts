import { defineBackground } from 'wxt/sandbox'
import { normalizeDomain } from '../src/blocking'

const STATE_KEY = 'fg-state'
const BLOCKLIST_KEY = 'fg-blocklist'
const TEMP_ALLOW_KEY = 'fg-temp-allow'
const TEMP_ALLOW_ALARM_PREFIX = 'fg-temp-allow-end:'

interface FGState {
  phase: 'idle' | 'focus' | 'break'
  alarmEnd: number | null
  sessionsCompleted: number
  totalFocusMinutes: number
  dailyTarget: number
  lastSessionDate: string
}

async function isBlockingActive(): Promise<boolean> {
  const r = await chrome.storage.local.get(STATE_KEY)
  const state = r[STATE_KEY] as FGState | undefined
  return state?.phase === 'focus'
}

async function syncBlockingRules() {
  const existing = await chrome.declarativeNetRequest.getDynamicRules()
  const removeRuleIds = existing.map((r) => r.id)

  const active = await isBlockingActive()
  if (!active) {
    if (removeRuleIds.length) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds })
    return
  }

  const [blocklistResult, tempAllowResult] = await Promise.all([
    chrome.storage.local.get(BLOCKLIST_KEY),
    chrome.storage.local.get(TEMP_ALLOW_KEY),
  ])
  const blocklist = (blocklistResult[BLOCKLIST_KEY] as string[]) ?? []
  const tempAllow = (tempAllowResult[TEMP_ALLOW_KEY] as Record<string, number>) ?? {}
  const now = Date.now()

  const domainsToBlock = [...new Set(blocklist.map(normalizeDomain).filter(Boolean))].filter(
    (d) => !tempAllow[d] || tempAllow[d] < now
  )

  const addRules = domainsToBlock.map((domain, i) => ({
    id: i + 1,
    priority: 1,
    action: {
      type: 'redirect' as const,
      redirect: { extensionPath: `/blocked.html?domain=${encodeURIComponent(domain)}` },
    },
    condition: {
      requestDomains: [domain],
      resourceTypes: ['main_frame' as chrome.declarativeNetRequest.ResourceType],
    },
  }))

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules })
}

export default defineBackground(() => {
  // Self-heal on every service-worker wake (alarm fire, browser restart,
  // extension reload) — the dynamic rule set does not otherwise survive
  // a browser restart without being rebuilt from persisted state.
  syncBlockingRules()
  chrome.runtime.onStartup.addListener(syncBlockingRules)
  chrome.runtime.onInstalled.addListener(syncBlockingRules)

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return
    if (changes[STATE_KEY] || changes[BLOCKLIST_KEY] || changes[TEMP_ALLOW_KEY]) {
      syncBlockingRules()
    }
  })

  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name.startsWith(TEMP_ALLOW_ALARM_PREFIX)) {
      const domain = alarm.name.slice(TEMP_ALLOW_ALARM_PREFIX.length)
      const r = await chrome.storage.local.get(TEMP_ALLOW_KEY)
      const tempAllow = (r[TEMP_ALLOW_KEY] as Record<string, number>) ?? {}
      delete tempAllow[domain]
      await chrome.storage.local.set({ [TEMP_ALLOW_KEY]: tempAllow })
      return
    }

    const r = await chrome.storage.local.get(STATE_KEY)
    const state = (r[STATE_KEY] as FGState) ?? ({} as FGState)

    if (alarm.name === 'fg-focus-end') {
      const sessions = (state.sessionsCompleted ?? 0) + 1
      await chrome.storage.local.set({
        [STATE_KEY]: { ...state, phase: 'break', sessionsCompleted: sessions, alarmEnd: null },
      })
      chrome.notifications.create('fg-focus-end', {
        type: 'basic',
        iconUrl: 'icons/48.png',
        title: 'Focus session complete! 🎉',
        message: `Session ${sessions} done. Time for a break.`,
      })
    } else if (alarm.name === 'fg-break-end') {
      await chrome.storage.local.set({ [STATE_KEY]: { ...state, phase: 'idle', alarmEnd: null } })
      chrome.notifications.create('fg-break-end', {
        type: 'basic',
        iconUrl: 'icons/48.png',
        title: 'Break over',
        message: 'Ready for your next focus session?',
      })
    }
  })

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'fg-temp-allow') return undefined
    ;(async () => {
      const domain: string = message.domain
      const expiresAt = Date.now() + 5 * 60 * 1000
      const r = await chrome.storage.local.get(TEMP_ALLOW_KEY)
      const tempAllow = (r[TEMP_ALLOW_KEY] as Record<string, number>) ?? {}
      tempAllow[domain] = expiresAt
      await chrome.storage.local.set({ [TEMP_ALLOW_KEY]: tempAllow })
      await chrome.alarms.create(`${TEMP_ALLOW_ALARM_PREFIX}${domain}`, { when: expiresAt })
      sendResponse({ ok: true, expiresAt })
    })()
    return true
  })

  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {})
})
