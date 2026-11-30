export function formatTime(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60)
  const s = Math.max(0, seconds) % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export interface FocusSettings {
  focusDuration: number
  shortBreak: number
  longBreak: number
  sessionsBeforeLong: number
}

export const DEFAULT_SETTINGS: FocusSettings = {
  focusDuration: 25,
  shortBreak: 5,
  longBreak: 15,
  sessionsBeforeLong: 4,
}

export function getBreakDuration(sessionsCompleted: number, settings: FocusSettings): number {
  return sessionsCompleted > 0 && sessionsCompleted % settings.sessionsBeforeLong === 0
    ? settings.longBreak
    : settings.shortBreak
}

export function getRemainingSeconds(alarmEnd: number | null): number {
  if (!alarmEnd) return 0
  return Math.max(0, Math.floor((alarmEnd - Date.now()) / 1000))
}
