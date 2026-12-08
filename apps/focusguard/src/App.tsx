import React, { useState, useEffect, useCallback } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { storageGet, storageSet } from '@bu/storage'
import { formatTime, getBreakDuration, getRemainingSeconds, DEFAULT_SETTINGS, type FocusSettings } from './timer'
import { normalizeDomain } from './blocking'

const BLUE = '#2563EB'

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
  const [tab, setTab] = useState<'timer'|'blocklist'|'settings'|'stats'>('timer')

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
    if (typeof chrome !== 'undefined' && chrome.alarms) await chrome.alarms.create('fg-focus-end', { when: alarmEnd })
    const today = new Date().toDateString()
    const updated: FGState = { ...state, phase: 'focus', alarmEnd, lastSessionDate: today }
    setState(updated); await storageSet(STATE_KEY, updated)
    show(`Focus started — ${settings.focusDuration} minutes`, 'success')
  }, [state, settings, show])

  const startBreak = useCallback(async () => {
    const breakDur = getBreakDuration(state.sessionsCompleted, settings)
    const alarmEnd = Date.now() + breakDur * 60 * 1000
    if (typeof chrome !== 'undefined' && chrome.alarms) await chrome.alarms.create('fg-break-end', { when: alarmEnd })
    const updated: FGState = { ...state, phase: 'break', alarmEnd }
    setState(updated); await storageSet(STATE_KEY, updated)
    show(`Break started — ${breakDur} minutes`, 'success')
  }, [state, settings, show])

  const stopTimer = useCallback(async () => {
    if (typeof chrome !== 'undefined' && chrome.alarms) await chrome.alarms.clearAll()
    const mins = state.phase === 'focus' ? Math.round((settings.focusDuration * 60 - remaining) / 60) : 0
    const updated: FGState = { ...state, phase: 'idle', alarmEnd: null, totalFocusMinutes: state.totalFocusMinutes + mins }
    setState(updated); await storageSet(STATE_KEY, updated)
    setConfirmStop(false); show('Timer stopped', 'info')
  }, [state, settings, remaining, show])

  const addSite = async () => {
    const site = normalizeDomain(newSite)
    if (!site) return
    if (blocklist.includes(site)) { show('Already in list', 'info'); return }
    await saveBlocklist([...blocklist, site])
    setNewSite('')
    show('Site added to blocklist', 'success')
  }

  const phaseColor = state.phase === 'focus' ? '#EF4444' : state.phase === 'break' ? '#10B981' : BLUE
  const displayRemaining = state.phase !== 'idle' ? remaining : settings.focusDuration * 60
  const TABS = [
    { id: 'timer', label: '⏱ Timer' },
    { id: 'blocklist', label: '🛡 Block' },
    { id: 'settings', label: '⚙ Settings' },
    { id: 'stats', label: '📊 Stats' },
  ] as const

  return (
    <div style={{ width: 340, minHeight: 480, background: '#fff', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '14px 16px 0', borderBottom: '1px solid #E8ECF4' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: phaseColor + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🛡</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>FocusGuard</div>
            <div style={{ fontSize: 11, color: '#6B7280' }}>Pomodoro Timer & Site Blocker</div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, background: state.phase === 'focus' ? '#FEE2E2' : state.phase === 'break' ? '#D1FAE5' : '#F3F4F6', color: state.phase === 'focus' ? '#B91C1C' : state.phase === 'break' ? '#065F46' : '#6B7280', borderRadius: 20, padding: '2px 10px', textTransform: 'capitalize' }}>{state.phase}</span>
        </div>
        <div style={{ display: 'flex' }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ flex: 1, height: 36, fontSize: 11, fontWeight: tab === t.id ? 600 : 400, color: tab === t.id ? BLUE : '#6B7280', background: 'none', border: 'none', cursor: 'pointer', borderBottom: tab === t.id ? `2px solid ${BLUE}` : '2px solid transparent' }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'timer' && (
        <div style={{ flex: 1, padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 140, height: 140, borderRadius: '50%', border: `4px solid ${phaseColor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: phaseColor + '0D' }}>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums', fontFamily: 'monospace' }}>{formatTime(displayRemaining)}</div>
          </div>
          <div style={{ fontSize: 13, color: '#6B7280', textAlign: 'center' }}>
            {state.phase === 'idle' ? `${settings.focusDuration}min focus session` : state.phase === 'focus' ? '🔥 Stay focused!' : '☕ Take a break'}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {state.phase === 'idle' && (
              <button onClick={startFocus} style={{ height: 40, padding: '0 20px', fontSize: 13, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer' }}>▶ Start Focus</button>
            )}
            {state.phase === 'focus' && (
              <button onClick={startBreak} style={{ height: 40, padding: '0 16px', fontSize: 13, fontWeight: 600, background: '#10B981', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer' }}>Take Break</button>
            )}
            {state.phase === 'break' && (
              <button onClick={startFocus} style={{ height: 40, padding: '0 20px', fontSize: 13, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer' }}>▶ Next Session</button>
            )}
            {state.phase !== 'idle' && (
              <button onClick={() => setConfirmStop(true)} style={{ height: 40, padding: '0 16px', fontSize: 13, fontWeight: 600, background: '#fff', color: '#6B7280', border: '1.5px solid #E8ECF4', borderRadius: 10, cursor: 'pointer' }}>■ Stop</button>
            )}
          </div>
          <div style={{ fontSize: 12, color: '#9CA3AF' }}>
            Sessions today: <strong style={{ color: '#111827' }}>{state.sessionsCompleted}</strong> / {state.dailyTarget}
          </div>
          <div style={{ width: '100%', height: 6, background: '#F3F4F6', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: phaseColor, borderRadius: 3, width: `${Math.min(100, (state.sessionsCompleted / state.dailyTarget) * 100)}%`, transition: 'width .4s' }} />
          </div>
        </div>
      )}

      {tab === 'blocklist' && (
        <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ background: '#F0F7FF', border: '1px solid #BFDBFE', borderRadius: 9, padding: 10, fontSize: 11, color: '#1E40AF', lineHeight: 1.6 }}>
            Sites here are blocked during active focus sessions. Enter domain names (e.g. twitter.com).
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input value={newSite} onChange={(e) => setNewSite(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSite()}
              placeholder="twitter.com, reddit.com…"
              style={{ flex: 1, height: 36, padding: '0 10px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827' }} />
            <button onClick={addSite} style={{ height: 36, padding: '0 14px', fontSize: 12, fontWeight: 600, background: BLUE, color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>Add</button>
          </div>
          {blocklist.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#9CA3AF' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🛡</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#6B7280' }}>No sites blocked</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>Add sites to block during focus sessions.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {blocklist.map((site) => (
                <div key={site} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', background: '#F8FAFC', border: '1px solid #E8ECF4', borderRadius: 8 }}>
                  <span style={{ fontSize: 13, color: '#374151' }}>{site}</span>
                  <button onClick={() => saveBlocklist(blocklist.filter((s) => s !== site))} style={{ fontSize: 12, color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer' }}>Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {([['focusDuration', 'Focus Duration (min)', 1, 120], ['shortBreak', 'Short Break (min)', 1, 30], ['longBreak', 'Long Break (min)', 1, 60], ['sessionsBeforeLong', 'Sessions before Long Break', 1, 10]] as const).map(([key, label, min, max]) => (
            <div key={key}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>{label}</div>
              <input type="number" min={min} max={max} value={settings[key]}
                onChange={(e) => saveSettings({ ...settings, [key]: Math.max(min, Math.min(max, parseInt(e.target.value) || min)) })}
                style={{ width: 80, height: 36, padding: '0 10px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827' }} />
            </div>
          ))}
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Daily session target</div>
            <input type="number" min={1} max={20} value={state.dailyTarget}
              onChange={(e) => { const v = { ...state, dailyTarget: parseInt(e.target.value) || 1 }; setState(v); storageSet(STATE_KEY, v) }}
              style={{ width: 80, height: 36, padding: '0 10px', fontSize: 13, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827' }} />
          </div>
        </div>
      )}

      {tab === 'stats' && (
        <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            ['Sessions completed', String(state.sessionsCompleted)],
            ['Total focus time', `${state.totalFocusMinutes} min`],
            ['Daily progress', `${state.sessionsCompleted}/${state.dailyTarget} sessions`],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#F8FAFC', border: '1px solid #E8ECF4', borderRadius: 9 }}>
              <span style={{ fontSize: 12, color: '#6B7280' }}>{label}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: BLUE }}>{value}</span>
            </div>
          ))}
          <button style={{ marginTop: 8, height: 36, fontSize: 12, color: '#EF4444', background: '#fff', border: '1px solid #FEE2E2', borderRadius: 9, cursor: 'pointer' }}
            onClick={async () => {
              const reset: FGState = { ...DEFAULT_STATE }
              setState(reset); await storageSet(STATE_KEY, reset)
              show('Stats reset', 'info')
            }}>Reset Stats</button>
        </div>
      )}

      {confirmStop && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: 20, margin: 16, maxWidth: 280, width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,.15)' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 6 }}>Stop Timer?</div>
            <div style={{ fontSize: 13, color: '#6B7280', marginBottom: 16 }}>Stop the current timer? Progress will be recorded.</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setConfirmStop(false)} style={{ flex: 1, height: 36, fontSize: 13, border: '1px solid #E8ECF4', borderRadius: 8, background: '#fff', cursor: 'pointer', color: '#374151' }}>Cancel</button>
              <button onClick={stopTimer} style={{ flex: 1, height: 36, fontSize: 13, fontWeight: 600, border: 'none', borderRadius: 8, background: '#EF4444', color: '#fff', cursor: 'pointer' }}>Stop</button>
            </div>
          </div>
        </div>
      )}
      <a
        href="https://buymeacoffee.com/jamesantony"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8, margin: '8px 12px 10px', padding: '10px 0', borderRadius: 10,
          fontSize: 13, fontWeight: 600, color: '#111827', textDecoration: 'none',
          background: '#FFDD00', boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFC800' }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.background = '#FFDD00' }}
      >
        ☕ Buy me a coffee
      </a>
    </div>
  )
}

export default function App() {
  return <ToastProvider><AppInner /></ToastProvider>
}
