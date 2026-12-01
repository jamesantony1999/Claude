import React, { useState, useEffect, useCallback } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, Input, Toggle, Tabs, TabList, Tab, TabPanel, EmptyState, Badge, ConfirmDialog } from '@bu/ui'
import { storageGet, storageSet } from '@bu/storage'
import { formatTime, getBreakDuration, getRemainingSeconds, DEFAULT_SETTINGS, type FocusSettings } from './timer'
import { normalizeDomain } from './blocking'

interface FGState {
  phase: 'idle' | 'focus' | 'break'
  alarmEnd: number | null
  sessionsCompleted: number
  totalFocusMinutes: number
  dailyTarget: number
  lastSessionDate: string
}

const STATE_KEY = 'fg-state'
const SETTINGS_KEY = 'fg-settings'
const BLOCKLIST_KEY = 'fg-blocklist'

const DEFAULT_STATE: FGState = {
  phase: 'idle', alarmEnd: null, sessionsCompleted: 0,
  totalFocusMinutes: 0, dailyTarget: 4, lastSessionDate: '',
}

function AppInner() {
  const { show } = useToast()
  const [state, setState] = useState<FGState>(DEFAULT_STATE)
  const [settings, setSettings] = useState<FocusSettings>(DEFAULT_SETTINGS)
  const [blocklist, setBlocklist] = useState<string[]>([])
  const [newSite, setNewSite] = useState('')
  const [remaining, setRemaining] = useState(0)
  const [confirmStop, setConfirmStop] = useState(false)

  useEffect(() => {
    storageGet<FGState>(STATE_KEY).then((s) => s && setState(s))
    storageGet<FocusSettings>(SETTINGS_KEY).then((s) => s && setSettings(s))
    storageGet<string[]>(BLOCKLIST_KEY).then((b) => b && setBlocklist(b))
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      storageGet<FGState>(STATE_KEY).then((s) => {
        if (s) { setState(s); setRemaining(getRemainingSeconds(s.alarmEnd)) }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const saveSettings = async (s: FocusSettings) => { setSettings(s); await storageSet(SETTINGS_KEY, s) }
  const saveBlocklist = async (b: string[]) => { setBlocklist(b); await storageSet(BLOCKLIST_KEY, b) }

  const startFocus = useCallback(async () => {
    const durationMs = settings.focusDuration * 60 * 1000
    const alarmEnd = Date.now() + durationMs
    await chrome.alarms.create('fg-focus-end', { when: alarmEnd })
    const today = new Date().toDateString()
    const updated: FGState = { ...state, phase: 'focus', alarmEnd, lastSessionDate: today }
    setState(updated); await storageSet(STATE_KEY, updated)
    show(`Focus started — ${settings.focusDuration} minutes`, 'success')
  }, [state, settings, show])

  const startBreak = useCallback(async () => {
    const breakDur = getBreakDuration(state.sessionsCompleted, settings)
    const alarmEnd = Date.now() + breakDur * 60 * 1000
    await chrome.alarms.create('fg-break-end', { when: alarmEnd })
    const updated: FGState = { ...state, phase: 'break', alarmEnd }
    setState(updated); await storageSet(STATE_KEY, updated)
    show(`Break started — ${breakDur} minutes`, 'success')
  }, [state, settings, show])

  const stopTimer = useCallback(async () => {
    await chrome.alarms.clearAll()
    const mins = state.phase === 'focus' ? Math.round((settings.focusDuration * 60 - remaining) / 60) : 0
    const updated: FGState = { ...state, phase: 'idle', alarmEnd: null, totalFocusMinutes: state.totalFocusMinutes + mins }
    setState(updated); await storageSet(STATE_KEY, updated)
    show('Timer stopped', 'info')
  }, [state, settings, remaining, show])

  const addSite = async () => {
    const site = normalizeDomain(newSite)
    if (!site) return
    if (blocklist.includes(site)) { show('Already in list', 'info'); return }
    await saveBlocklist([...blocklist, site])
    setNewSite('')
    show('Site added to blocklist', 'success')
  }

  const phaseColor = state.phase === 'focus' ? '#EF4444' : state.phase === 'break' ? '#10B981' : 'var(--accent)'
  const displayRemaining = state.phase !== 'idle' ? remaining : settings.focusDuration * 60

  return (
    <div className="flex flex-col bg-[var(--bg-primary)] w-full" style={{ minHeight: '100vh' }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: phaseColor }}>F</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">FocusGuard</span>
        <Badge variant={state.phase === 'focus' ? 'error' : state.phase === 'break' ? 'success' : 'default'} className="ml-auto capitalize">{state.phase}</Badge>
      </div>

      <Tabs defaultTab="timer">
        <TabList>
          <Tab id="timer">Timer</Tab>
          <Tab id="blocklist">Blocklist</Tab>
          <Tab id="settings">Settings</Tab>
          <Tab id="stats">Stats</Tab>
        </TabList>

        <TabPanel id="timer">
          <div className="p-6 flex flex-col items-center gap-4">
            <div className="relative w-32 h-32 flex items-center justify-center rounded-full border-4" style={{ borderColor: phaseColor }}>
              <div className="text-3xl font-mono font-bold text-[var(--text-primary)]">{formatTime(displayRemaining)}</div>
            </div>
            <div className="text-sm text-[var(--text-secondary)] capitalize">
              {state.phase === 'idle' ? `${settings.focusDuration}min focus session` : state.phase === 'focus' ? 'Stay focused!' : 'Take a break'}
            </div>
            <div className="flex gap-2">
              {state.phase === 'idle' && <Button onClick={startFocus}>▶ Start Focus</Button>}
              {state.phase === 'focus' && <Button variant="secondary" onClick={startBreak}>Take Break</Button>}
              {state.phase === 'break' && <Button onClick={startFocus}>▶ Next Session</Button>}
              {state.phase !== 'idle' && <Button variant="ghost" onClick={() => setConfirmStop(true)}>■ Stop</Button>}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Sessions today: <strong>{state.sessionsCompleted}</strong> / {state.dailyTarget} target
            </div>
            <div className="w-full bg-[var(--bg-secondary)] rounded-full h-1.5">
              <div className="h-1.5 rounded-full transition-all" style={{ width: `${Math.min(100, (state.sessionsCompleted / state.dailyTarget) * 100)}%`, background: phaseColor }} />
            </div>
          </div>
        </TabPanel>

        <TabPanel id="blocklist">
          <div className="p-3 space-y-3">
            <div className="text-xs text-[var(--text-secondary)] p-2 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)]">
              Sites below are blocked automatically for the duration of an active focus session, and unblocked
              as soon as you end it or take a break. Enter domain names (e.g. twitter.com) — subdomains are
              covered too.
            </div>
            <div className="flex gap-2">
              <input value={newSite} onChange={(e) => setNewSite(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSite()}
                placeholder="twitter.com, reddit.com..."
                className="flex-1 h-8 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]" />
              <Button size="sm" onClick={addSite}>Add</Button>
            </div>
            {blocklist.length === 0 ? (
              <EmptyState icon="🛡️" title="No sites blocked" description="Add sites to block during focus sessions." />
            ) : (
              <div className="space-y-1">
                {blocklist.map((site) => (
                  <div key={site} className="flex items-center justify-between px-2.5 py-1.5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg">
                    <span className="text-sm text-[var(--text-primary)]">{site}</span>
                    <button onClick={() => saveBlocklist(blocklist.filter((s) => s !== site))} className="text-xs text-red-500 hover:text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabPanel>

        <TabPanel id="settings">
          <div className="p-3 space-y-3">
            {([['focusDuration', 'Focus Duration (min)', 1, 120], ['shortBreak', 'Short Break (min)', 1, 30], ['longBreak', 'Long Break (min)', 1, 60], ['sessionsBeforeLong', 'Sessions before Long Break', 1, 10]] as const).map(([key, label, min, max]) => (
              <div key={key} className="flex flex-col gap-1">
                <label className="text-xs text-[var(--text-secondary)]">{label}</label>
                <input type="number" min={min} max={max} value={settings[key]}
                  onChange={(e) => saveSettings({ ...settings, [key]: Math.max(min, Math.min(max, parseInt(e.target.value) || min)) })}
                  className="h-8 w-24 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]" />
              </div>
            ))}
            <div className="flex flex-col gap-1">
              <label className="text-xs text-[var(--text-secondary)]">Daily session target</label>
              <input type="number" min={1} max={20} value={state.dailyTarget}
                onChange={(e) => { const v = { ...state, dailyTarget: parseInt(e.target.value) || 1 }; setState(v); storageSet(STATE_KEY, v) }}
                className="h-8 w-24 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]" />
            </div>
          </div>
        </TabPanel>

        <TabPanel id="stats">
          <div className="p-3 space-y-2">
            {[
              ['Sessions completed', state.sessionsCompleted],
              ['Total focus time', `${state.totalFocusMinutes} min`],
              ['Daily target', `${state.sessionsCompleted}/${state.dailyTarget} sessions`],
            ].map(([label, value]) => (
              <div key={label as string} className="flex justify-between items-center p-2.5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg">
                <span className="text-xs text-[var(--text-secondary)]">{label}</span>
                <span className="text-sm font-semibold text-[var(--accent)]">{String(value)}</span>
              </div>
            ))}
            <Button size="sm" variant="ghost" className="text-red-500 w-full"
              onClick={async () => {
                const reset: FGState = { ...DEFAULT_STATE }
                setState(reset); await storageSet(STATE_KEY, reset)
                show('Stats reset', 'info')
              }}>Reset Stats</Button>
          </div>
        </TabPanel>
      </Tabs>

      <ConfirmDialog
        open={confirmStop}
        onClose={() => setConfirmStop(false)}
        onConfirm={stopTimer}
        title="Stop Timer"
        message="Stop the current timer? Progress will be recorded."
        confirmLabel="Stop"
        danger
      />
    </div>
  )
}

export default function App() {
  return <ToastProvider><AppInner /></ToastProvider>
}
