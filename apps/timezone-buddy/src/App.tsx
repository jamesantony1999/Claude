import React, { useState, useEffect } from 'react'
import { useToast } from '@bu/hooks'
import { Button, SearchInput, EmptyState, Badge, Toggle } from '@bu/ui'
import { storageGet, storageSet } from '@bu/storage'

interface CityEntry {
  id: string
  name: string
  tz: string
}

const ALL_CITIES: { name: string; tz: string; region: string }[] = [
  { name: 'New York', tz: 'America/New_York', region: 'Americas' },
  { name: 'Los Angeles', tz: 'America/Los_Angeles', region: 'Americas' },
  { name: 'Chicago', tz: 'America/Chicago', region: 'Americas' },
  { name: 'Toronto', tz: 'America/Toronto', region: 'Americas' },
  { name: 'São Paulo', tz: 'America/Sao_Paulo', region: 'Americas' },
  { name: 'London', tz: 'Europe/London', region: 'Europe' },
  { name: 'Paris', tz: 'Europe/Paris', region: 'Europe' },
  { name: 'Berlin', tz: 'Europe/Berlin', region: 'Europe' },
  { name: 'Amsterdam', tz: 'Europe/Amsterdam', region: 'Europe' },
  { name: 'Madrid', tz: 'Europe/Madrid', region: 'Europe' },
  { name: 'Istanbul', tz: 'Europe/Istanbul', region: 'Europe' },
  { name: 'Moscow', tz: 'Europe/Moscow', region: 'Europe' },
  { name: 'Dubai', tz: 'Asia/Dubai', region: 'Asia' },
  { name: 'Mumbai', tz: 'Asia/Kolkata', region: 'Asia' },
  { name: 'Delhi', tz: 'Asia/Kolkata', region: 'Asia' },
  { name: 'Kolkata', tz: 'Asia/Kolkata', region: 'Asia' },
  { name: 'Bangkok', tz: 'Asia/Bangkok', region: 'Asia' },
  { name: 'Singapore', tz: 'Asia/Singapore', region: 'Asia' },
  { name: 'Hong Kong', tz: 'Asia/Hong_Kong', region: 'Asia' },
  { name: 'Shanghai', tz: 'Asia/Shanghai', region: 'Asia' },
  { name: 'Beijing', tz: 'Asia/Shanghai', region: 'Asia' },
  { name: 'Tokyo', tz: 'Asia/Tokyo', region: 'Asia' },
  { name: 'Seoul', tz: 'Asia/Seoul', region: 'Asia' },
  { name: 'Sydney', tz: 'Australia/Sydney', region: 'Oceania' },
  { name: 'Melbourne', tz: 'Australia/Melbourne', region: 'Oceania' },
  { name: 'Auckland', tz: 'Pacific/Auckland', region: 'Oceania' },
  { name: 'Johannesburg', tz: 'Africa/Johannesburg', region: 'Africa' },
  { name: 'Cairo', tz: 'Africa/Cairo', region: 'Africa' },
  { name: 'Lagos', tz: 'Africa/Lagos', region: 'Africa' },
  { name: 'Nairobi', tz: 'Africa/Nairobi', region: 'Africa' },
]

function formatTime(tz: string, use24h: boolean, date = new Date()): string {
  return date.toLocaleTimeString('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: !use24h })
}

function formatDate(tz: string, date = new Date()): string {
  return date.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' })
}

function getOffset(tz: string): string {
  const d = new Date()
  const local = d.getTime()
  const tzTime = new Date(d.toLocaleString('en-US', { timeZone: tz })).getTime()
  const off = Math.round((tzTime - new Date(d.toLocaleString('en-US')).getTime()) / 60000)
  const h = Math.floor(Math.abs(off) / 60)
  const m = Math.abs(off) % 60
  return `UTC${off >= 0 ? '+' : '-'}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function getHour(tz: string, date = new Date()): number {
  return parseInt(date.toLocaleString('en-US', { timeZone: tz, hour: 'numeric', hour12: false }), 10)
}

function isDaytime(tz: string): boolean {
  const h = getHour(tz)
  return h >= 6 && h < 20
}

export default function App() {
  const { show } = useToast()
  const defaultCities: CityEntry[] = [
    { id: '1', name: 'New York', tz: 'America/New_York' },
    { id: '2', name: 'London', tz: 'Europe/London' },
    { id: '3', name: 'Tokyo', tz: 'Asia/Tokyo' },
  ]
  const [cities, setCitiesState] = useState<CityEntry[]>(defaultCities)
  const [settings, setSettingsState] = useState<{ use24h: boolean }>({ use24h: false })
  useEffect(() => {
    storageGet<CityEntry[]>('tzb-cities').then((v) => setCitiesState(v ?? defaultCities))
    storageGet<{ use24h: boolean }>('tzb-settings').then((v) => setSettingsState(v ?? { use24h: false }))
  }, [])
  function setCities(update: CityEntry[] | ((prev: CityEntry[]) => CityEntry[])) {
    setCitiesState((prev) => {
      const next = typeof update === 'function' ? (update as (p: CityEntry[]) => CityEntry[])(prev) : update
      storageSet('tzb-cities', next)
      return next
    })
  }
  function setSettings(val: { use24h: boolean }) {
    setSettingsState(val)
    storageSet('tzb-settings', val)
  }
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'clocks' | 'add' | 'meeting'>('clocks')
  const [tick, setTick] = useState(new Date())
  const [meetDate, setMeetDate] = useState(() => {
    const d = new Date(); d.setMinutes(0, 0, 0); return d.toISOString().slice(0, 16)
  })
  const [meetTz, setMeetTz] = useState('America/New_York')

  const use24h = settings.use24h ?? false

  useEffect(() => {
    const id = setInterval(() => setTick(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  function addCity(city: { name: string; tz: string }) {
    if (cities.some((c) => c.tz === city.tz && c.name === city.name)) {
      show('City already added', 'info'); return
    }
    const updated = [...cities, { id: Date.now().toString(36), name: city.name, tz: city.tz }]
    setCities(updated); show(`Added ${city.name}`, 'success')
  }

  function removeCity(id: string) {
    setCities(cities.filter((c) => c.id !== id))
  }

  const filtered = ALL_CITIES.filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.region.toLowerCase().includes(search.toLowerCase()))

  const meetingDate = new Date(meetDate)
  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone

  const TABS = [
    { id: 'clocks', label: 'Clocks', icon: '🕐' },
    { id: 'add', label: 'Add City', icon: '➕' },
    { id: 'meeting', label: 'Meeting', icon: '📅' },
  ] as const

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 380, minHeight: 480 }}>
      {/* Gradient header */}
      <div style={{ background: 'linear-gradient(135deg, #0369A1 0%, #0E7490 100%)' }} className="px-4 pt-4 pb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl shadow-sm">🌍</div>
            <div>
              <h1 className="text-white font-bold text-base leading-tight">TimeZone Buddy</h1>
              <p className="text-sky-200 text-xs">World clocks & meeting planner</p>
            </div>
          </div>
          <Toggle
            checked={use24h}
            onChange={(v) => setSettings({ use24h: v })}
            label="24h"
            labelClassName="text-white text-xs"
          />
        </div>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs flex-shrink-0 transition-all ${tab === t.id ? 'bg-white text-sky-700 font-semibold shadow-sm' : 'bg-white/15 text-white hover:bg-white/25'}`}>
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'clocks' && (
        <div className="flex-1 p-3 space-y-2 overflow-y-auto">
          {/* Local time hero */}
          <div className="bg-gradient-to-br from-sky-50 to-cyan-50 dark:from-sky-900/30 dark:to-cyan-900/30 border border-sky-200 dark:border-sky-700 rounded-2xl p-3">
            <p className="text-xs font-medium text-sky-600 dark:text-sky-400 mb-0.5">Your local time</p>
            <p className="text-2xl font-bold tabular-nums text-sky-800 dark:text-sky-200">{formatTime(localTz, use24h, tick)}</p>
            <p className="text-xs text-sky-500 dark:text-sky-400">{formatDate(localTz, tick)} · {getOffset(localTz)}</p>
          </div>

          {cities.length === 0 ? (
            <EmptyState title="No cities" description='Add cities from the "Add City" tab.' />
          ) : (
            cities.map((city) => {
              const day = isDaytime(city.tz)
              return (
                <div key={city.id} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-sky-300 transition-colors group">
                  <span className="text-xl">{day ? '☀️' : '🌙'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{city.name}</p>
                    <p className="text-xs text-[var(--text-tertiary)]">{formatDate(city.tz, tick)} · {getOffset(city.tz)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold tabular-nums text-[var(--text-primary)]">{formatTime(city.tz, use24h, tick)}</p>
                  </div>
                  <button onClick={() => removeCity(city.id)} className="opacity-0 group-hover:opacity-100 text-xs text-[var(--text-tertiary)] hover:text-red-500 transition-all ml-1">✕</button>
                </div>
              )
            })
          )}
        </div>
      )}

      {tab === 'add' && (
        <div className="flex-1 p-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search cities or regions…" className="mb-2" />
          <div className="space-y-1 overflow-y-auto" style={{ maxHeight: 360 }}>
            {filtered.map((city) => {
              const added = cities.some((c) => c.tz === city.tz && c.name === city.name)
              return (
                <div key={`${city.name}-${city.tz}`} className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[var(--bg-secondary)] transition-colors">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{city.name}</p>
                    <p className="text-xs text-[var(--text-tertiary)]">{city.region} · {getOffset(city.tz)}</p>
                  </div>
                  <button
                    onClick={() => addCity(city)}
                    disabled={added}
                    className={`h-7 px-3 text-xs font-medium rounded-lg transition-colors ${added ? 'bg-green-100 text-green-600 cursor-default' : 'bg-sky-500 text-white hover:bg-sky-600'}`}>
                    {added ? '✓ Added' : '+ Add'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'meeting' && (
        <div className="p-3 space-y-3">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] mb-1 block">Meeting date & time</label>
            <input type="datetime-local" value={meetDate} onChange={(e) => setMeetDate(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-[var(--text-primary)]" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] mb-1 block">Reference timezone</label>
            <select value={meetTz} onChange={(e) => setMeetTz(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-[var(--text-primary)]">
              {[...new Set(ALL_CITIES.map((c) => c.tz))].sort().map((tz) => <option key={tz} value={tz}>{tz}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wide">Your cities</p>
            {cities.map((city) => {
              const utcMs = new Date(meetDate).getTime()
              const refOff = new Date(new Date(meetDate).toLocaleString('en-US', { timeZone: meetTz })).getTime() - new Date(new Date(meetDate).toLocaleString('en-US')).getTime()
              const targetTime = new Date(utcMs - refOff)
              const h = getHour(city.tz, targetTime)
              const isWork = h >= 9 && h < 18
              return (
                <div key={city.id} className={`flex items-center justify-between p-2.5 rounded-xl border ${isWork ? 'border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800' : 'border-[var(--border)] bg-[var(--bg-secondary)]'}`}>
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{city.name}</p>
                    <p className="text-xs text-[var(--text-tertiary)]">{getOffset(city.tz)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[var(--text-primary)]">{formatTime(city.tz, use24h, targetTime)}</p>
                    <p className={`text-xs font-medium ${isWork ? 'text-green-600 dark:text-green-400' : 'text-amber-500'}`}>{isWork ? '✓ Work hours' : '⚠ Off hours'}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
