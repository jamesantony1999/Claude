import React, { useState, useEffect } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, SearchInput, EmptyState, Badge, Toggle } from '@bu/ui'
import { copyToClipboard } from '@bu/utils'
import { storageGet, storageSet } from '@bu/storage'
import { POPULAR_CITIES, getTimeInZone, getDateInZone, getOffsetLabel, isWorkingHour, type CityTz } from './timezones'

interface SavedCity extends CityTz { id: string }
const STORAGE_KEY = 'tzb-cities'
const SETTINGS_KEY = 'tzb-settings'

function AppInner() {
  const { show } = useToast()
  const [cities, setCities] = useState<SavedCity[]>([])
  const [search, setSearch] = useState('')
  const [use24h, setUse24h] = useState(false)
  const [tab, setTab] = useState<'clocks' | 'add' | 'meeting'>('clocks')
  const [tick, setTick] = useState(0)
  const [meetDate, setMeetDate] = useState(new Date().toISOString().slice(0, 16))
  const [meetTz, setMeetTz] = useState('America/New_York')

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    storageGet<SavedCity[]>(STORAGE_KEY).then((c) => { if (c) setCities(c) })
    storageGet<{ use24h: boolean }>(SETTINGS_KEY).then((s) => { if (s) setUse24h(s.use24h) })
  }, [])

  const saveCities = async (updated: SavedCity[]) => { setCities(updated); await storageSet(STORAGE_KEY, updated) }

  const addCity = async (city: CityTz) => {
    if (cities.find((c) => c.timezone === city.timezone && c.city === city.city)) { show('Already added', 'info'); return }
    await saveCities([...cities, { ...city, id: Date.now().toString(36) }])
    setTab('clocks'); setSearch('')
  }

  const removeCity = async (id: string) => { await saveCities(cities.filter((c) => c.id !== id)) }

  const moveCity = async (id: string, dir: -1 | 1) => {
    const idx = cities.findIndex((c) => c.id === id)
    if (idx < 0) return
    const updated = [...cities]
    const swap = idx + dir
    if (swap < 0 || swap >= updated.length) return
    ;[updated[idx], updated[swap]] = [updated[swap], updated[idx]]
    await saveCities(updated)
  }

  const toggle24h = async (v: boolean) => { setUse24h(v); await storageSet(SETTINGS_KEY, { use24h: v }) }

  const filtered = POPULAR_CITIES.filter((c) =>
    !search || c.city.toLowerCase().includes(search.toLowerCase()) || c.country.toLowerCase().includes(search.toLowerCase())
  )

  const meetingDate = new Date(meetDate)
  const isValidMeetDate = !isNaN(meetingDate.getTime())

  const copyMeeting = async () => {
    if (!isValidMeetDate || cities.length === 0) return
    const lines = [`Meeting: ${meetDate.replace('T', ' ')}\n`, ...cities.map((c) => `${c.city}: ${getTimeInZone(c.timezone, use24h, meetingDate)} (${getOffsetLabel(c.timezone, meetingDate)})`)]
    await copyToClipboard(lines.join('\n'))
    show('Meeting times copied!', 'success')
  }

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 460 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>T</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">TimeZone Buddy</span>
        <div className="ml-auto flex items-center gap-2">
          <Toggle checked={use24h} onChange={toggle24h} label="24h" />
        </div>
      </div>

      <div className="flex border-b border-[var(--border)]">
        {(['clocks', 'add', 'meeting'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2 text-xs font-medium border-b-2 transition-colors capitalize ${tab === t ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
            {t === 'clocks' ? '🕐 Clocks' : t === 'add' ? '+ Add City' : '📅 Meeting'}
          </button>
        ))}
      </div>

      {tab === 'clocks' && (
        <div className="p-3 space-y-1.5 overflow-y-auto" style={{ maxHeight: 400 }}>
          {cities.length === 0 ? (
            <EmptyState icon="🌍" title="No cities added" description='Click "+ Add City" to track time zones.' action={<Button size="sm" onClick={() => setTab('add')}>Add City</Button>} />
          ) : cities.map((c, i) => (
            <div key={c.id} className="flex items-center gap-2 p-2.5 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium text-[var(--text-primary)]">{c.city}</span>
                  <span className="text-xs text-[var(--text-tertiary)]">{c.country}</span>
                  {isWorkingHour(c.timezone) && <Badge variant="success">Working</Badge>}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">{getOffsetLabel(c.timezone)}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-mono font-semibold text-[var(--text-primary)]">{getTimeInZone(c.timezone, use24h)}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">{getDateInZone(c.timezone)}</div>
              </div>
              <div className="flex flex-col gap-0.5">
                <button onClick={() => moveCity(c.id, -1)} disabled={i === 0} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30 text-xs leading-none">▲</button>
                <button onClick={() => moveCity(c.id, 1)} disabled={i === cities.length - 1} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30 text-xs leading-none">▼</button>
              </div>
              <button onClick={() => removeCity(c.id)} className="text-[var(--text-tertiary)] hover:text-red-500 text-xs">✕</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'add' && (
        <div className="p-3 space-y-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search cities..." />
          <div className="overflow-y-auto space-y-1" style={{ maxHeight: 360 }}>
            {filtered.map((c) => (
              <button key={`${c.city}-${c.timezone}`} onClick={() => addCity(c)}
                className="w-full flex items-center justify-between px-3 py-2 text-left rounded-lg hover:bg-[var(--bg-secondary)] transition-colors">
                <div>
                  <span className="text-sm text-[var(--text-primary)]">{c.city}</span>
                  <span className="text-xs text-[var(--text-secondary)] ml-2">{c.country}</span>
                </div>
                <span className="text-xs text-[var(--text-tertiary)]">{getOffsetLabel(c.timezone)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'meeting' && (
        <div className="p-3 space-y-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-[var(--text-secondary)]">Meeting Date & Time</label>
            <input type="datetime-local" value={meetDate} onChange={(e) => setMeetDate(e.target.value)}
              className="h-8 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]" />
          </div>
          {cities.length === 0 ? (
            <EmptyState icon="📅" title="No cities" description="Add cities in the Clocks tab first." />
          ) : (
            <div className="space-y-1.5">
              {cities.map((c) => {
                const working = isValidMeetDate ? isWorkingHour(c.timezone, meetingDate) : false
                return (
                  <div key={c.id} className="flex items-center justify-between p-2 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg">
                    <div>
                      <span className="text-sm text-[var(--text-primary)]">{c.city}</span>
                      {working && <Badge variant="success" className="ml-2">Working hours</Badge>}
                      {isValidMeetDate && !working && <Badge variant="warning" className="ml-2">Off-hours</Badge>}
                    </div>
                    <span className="text-sm font-mono text-[var(--text-primary)]">
                      {isValidMeetDate ? getTimeInZone(c.timezone, use24h, meetingDate) : '—'}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
          {cities.length > 0 && (
            <Button size="sm" variant="secondary" className="w-full" onClick={copyMeeting}>Copy Meeting Times</Button>
          )}
        </div>
      )}
    </div>
  )
}

export default function App() {
  return <ToastProvider><AppInner /></ToastProvider>
}
