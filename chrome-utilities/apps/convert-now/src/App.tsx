import React, { useState, useCallback, useEffect } from 'react'
import { EmptyState, useToast } from '@chrome-utils/ui'
import { CATEGORIES, convert, type Category } from './conversions'
import { copyToClipboard, roundTo } from '@chrome-utils/utilities'

interface HistoryEntry {
  id: string
  fromValue: number
  fromUnit: string
  toValue: number
  toUnit: string
  category: Category
  timestamp: number
}

interface StoredData {
  lastCategory: Category
  lastFromUnit: Record<string, string>
  lastToUnit: Record<string, string>
  history: HistoryEntry[]
  precision: number
}

const STORAGE_KEY = 'convertnow-data'

async function loadData(): Promise<StoredData> {
  if (typeof chrome === 'undefined' || !chrome.storage) {
    return { lastCategory: 'length', lastFromUnit: {} as Record<string, string>, lastToUnit: {} as Record<string, string>, history: [], precision: 4 }
  }
  const result = await chrome.storage.local.get(STORAGE_KEY)
  return (result[STORAGE_KEY] as StoredData) ?? { lastCategory: 'length', lastFromUnit: {} as Record<string, string>, lastToUnit: {} as Record<string, string>, history: [], precision: 4 }
}

async function saveData(data: StoredData): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [STORAGE_KEY]: data })
}

export default function App() {
  const { show } = useToast()
  const [loaded, setLoaded] = useState(false)
  const [category, setCategory] = useState<Category>('length')
  const [fromUnitId, setFromUnitId] = useState('m')
  const [toUnitId, setToUnitId] = useState('ft')
  const [inputValue, setInputValue] = useState('1')
  const [result, setResult] = useState('')
  const [precision, setPrecision] = useState(4)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [tab, setTab] = useState<'convert' | 'history'>('convert')
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadData().then((data) => {
      setCategory(data.lastCategory)
      const cat = CATEGORIES.find((c) => c.id === data.lastCategory)
      if (cat) {
        setFromUnitId(data.lastFromUnit[data.lastCategory] ?? cat.units[0].id)
        setToUnitId(data.lastToUnit[data.lastCategory] ?? cat.units[1]?.id ?? cat.units[0].id)
      }
      setHistory(data.history ?? [])
      setPrecision(data.precision ?? 4)
      setLoaded(true)
    })
  }, [])

  const catDef = CATEGORIES.find((c) => c.id === category)!
  const unitOptions = catDef.units.map((u) => ({ value: u.id, label: `${u.label} (${u.symbol})` }))

  const computeResult = useCallback(() => {
    const num = parseFloat(inputValue)
    if (isNaN(num)) { setResult(''); return }
    const r = convert(num, fromUnitId, toUnitId, category)
    if (isNaN(r)) { setResult('Error'); return }
    setResult(roundTo(r, precision).toString())
  }, [inputValue, fromUnitId, toUnitId, category, precision])

  useEffect(() => { if (loaded) computeResult() }, [inputValue, fromUnitId, toUnitId, category, precision, loaded, computeResult])

  async function handleSwap() {
    const oldFrom = fromUnitId
    setFromUnitId(toUnitId)
    setToUnitId(oldFrom)
    setInputValue(result || '0')
  }

  async function handleCopy() {
    if (!result) return
    const fromUnit = catDef.units.find((u) => u.id === fromUnitId)
    const toUnit = catDef.units.find((u) => u.id === toUnitId)
    const text = `${inputValue} ${fromUnit?.symbol} = ${result} ${toUnit?.symbol}`
    const ok = await copyToClipboard(text)
    show(ok ? 'Copied!' : 'Copy failed', ok ? 'success' : 'error')
  }

  async function handleSaveHistory() {
    const num = parseFloat(inputValue)
    if (isNaN(num) || !result) return
    const entry: HistoryEntry = {
      id: `${Date.now()}`,
      fromValue: num,
      fromUnit: fromUnitId,
      toValue: parseFloat(result),
      toUnit: toUnitId,
      category,
      timestamp: Date.now(),
    }
    const newHistory = [entry, ...history].slice(0, 50)
    setHistory(newHistory)
    const data = await loadData()
    await saveData({ ...data, history: newHistory })
    show('Saved to history', 'success')
  }

  async function handleChangeCategory(cat: Category) {
    setCategory(cat)
    const def = CATEGORIES.find((c) => c.id === cat)!
    const data = await loadData()
    const newFrom = data.lastFromUnit[cat] ?? def.units[0].id
    const newTo = data.lastToUnit[cat] ?? def.units[1]?.id ?? def.units[0].id
    setFromUnitId(newFrom)
    setToUnitId(newTo)
    await saveData({ ...data, lastCategory: cat })
  }

  const filteredCategories = CATEGORIES.filter((c) =>
    !search || c.label.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex flex-col h-full bg-[var(--bg-primary)]">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">C</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">ConvertNow</span>
        <div className="ml-auto flex gap-1">
          <button
            onClick={() => setTab('convert')}
            className={`px-2.5 py-1 text-xs rounded-md transition-colors ${tab === 'convert' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'}`}
          >Convert</button>
          <button
            onClick={() => setTab('history')}
            className={`px-2.5 py-1 text-xs rounded-md transition-colors ${tab === 'history' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'}`}
          >History</button>
        </div>
      </div>

      {tab === 'convert' ? (
        <div className="flex-1 overflow-y-auto">
          <div className="p-3 border-b border-[var(--border)]">
            <input
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-7 px-2.5 text-xs bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] mb-2"
            />
            <div className="grid grid-cols-4 gap-1">
              {filteredCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleChangeCategory(cat.id)}
                  className={`flex flex-col items-center gap-0.5 p-1.5 rounded-lg text-xs transition-colors ${
                    category === cat.id
                      ? 'bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/30'
                      : 'hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="text-base">{cat.icon}</span>
                  <span className="leading-tight text-center">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-xs text-[var(--text-secondary)] mb-1 block">From</label>
                  <input
                    type="number"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]"
                    placeholder="Enter value"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-[var(--text-secondary)] mb-1 block">Unit</label>
                  <select
                    value={fromUnitId}
                    onChange={(e) => setFromUnitId(e.target.value)}
                    className="w-full h-10 px-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]"
                  >
                    {unitOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  onClick={handleSwap}
                  className="h-7 w-7 flex items-center justify-center rounded-full bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] hover:text-white text-[var(--text-secondary)] transition-colors text-sm"
                  aria-label="Swap units"
                >⇅</button>
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-xs text-[var(--text-secondary)] mb-1 block">To</label>
                  <div className="w-full h-10 px-3 text-sm bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-lg flex items-center font-medium text-[var(--text-primary)]">
                    {result || '—'}
                  </div>
                </div>
                <div className="flex-1">
                  <label className="text-xs text-[var(--text-secondary)] mb-1 block">Unit</label>
                  <select
                    value={toUnitId}
                    onChange={(e) => setToUnitId(e.target.value)}
                    className="w-full h-10 px-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]"
                  >
                    {unitOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--text-secondary)] whitespace-nowrap">Precision</label>
              <input
                type="range" min={0} max={10} value={precision}
                onChange={(e) => setPrecision(Number(e.target.value))}
                className="flex-1 accent-[var(--accent)]"
              />
              <span className="text-xs font-medium text-[var(--text-primary)] w-4">{precision}</span>
            </div>

            <div className="flex gap-2">
              <button onClick={handleCopy} className="flex-1 h-8 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors">
                Copy Result
              </button>
              <button onClick={handleSaveHistory} className="flex-1 h-8 text-xs rounded-lg bg-[var(--accent)] text-white hover:opacity-90 transition-opacity">
                Save
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3">
          {history.length === 0 ? (
            <EmptyState title="No history yet" description="Save conversions to see them here." />
          ) : (
            <div className="space-y-1.5">
              {history.map((entry) => {
                const cat = CATEGORIES.find((c) => c.id === entry.category)
                const fromUnit = cat?.units.find((u) => u.id === entry.fromUnit)
                const toUnit = cat?.units.find((u) => u.id === entry.toUnit)
                return (
                  <div key={entry.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)]">
                    <div>
                      <p className="text-xs font-medium text-[var(--text-primary)]">
                        {entry.fromValue} {fromUnit?.symbol} → {roundTo(entry.toValue, 4)} {toUnit?.symbol}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)]">{cat?.label}</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(`${entry.fromValue} ${fromUnit?.symbol} = ${roundTo(entry.toValue, 4)} ${toUnit?.symbol}`).then(() => show('Copied!', 'success'))}
                      className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors px-1"
                    >Copy</button>
                  </div>
                )
              })}
              <button
                onClick={async () => {
                  setHistory([])
                  const data = await loadData()
                  await saveData({ ...data, history: [] })
                  show('History cleared', 'info')
                }}
                className="w-full h-7 text-xs text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >Clear History</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
