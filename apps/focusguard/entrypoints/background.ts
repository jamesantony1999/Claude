import { defineBackground } from 'wxt/sandbox'

const STATE_KEY = 'fg-state'

export default defineBackground(() => {
  chrome.alarms.onAlarm.addListener(async (alarm) => {
    const r = await chrome.storage.local.get(STATE_KEY)
    const state = r[STATE_KEY] ?? {}

    if (alarm.name === 'fg-focus-end') {
      const sessions = (state.sessionsCompleted ?? 0) + 1
      await chrome.storage.local.set({ [STATE_KEY]: { ...state, phase: 'break', sessionsCompleted: sessions, alarmEnd: null } })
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
})
