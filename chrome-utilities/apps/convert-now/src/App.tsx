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

  const fromUnit = catDef.units.find((u) => u.id === fromUnitId)
  const toUnit = catDef.units.find((u) => u.id === toUnitId)

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 380, minHeight: 520 }}>
      {/* Gradient header */}
      <div style={{ background: 'linear-gradient(135deg, #16A34A 0%, #15803D 100%)' }} className="px-4 pt-4 pb-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl shadow-sm">⇄</div>
            <div>
              <h1 className="text-white font-bold text-base leading-tight">ConvertNow</h1>
              <p className="text-green-100 text-xs">Unit converter</p>
            </div>
          </div>
          <div className="flex gap-1 bg-white/15 rounded-lg p-0.5">
            {(['convert', 'history'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all capitalize ${tab === t ? 'bg-white text-green-700 shadow-sm' : 'text-white hover:bg-white/10'}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
        {/* Category icon strip */}
        {tab === 'convert' && (
          <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.slice(0, 7).map((cat) => (
              <button key={cat.id} onClick={() => handleChangeCategory(cat.id)}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all flex-shrink-0 ${category === cat.id ? 'bg-white text-green-700 font-semibold shadow-sm' : 'bg-white/15 text-white hover:bg-white/25'}`}>
                <span className="text-sm">{cat.icon}</span>
                <span className="text-[10px]">{cat.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'convert' ? (
        <div className="flex-1 p-4 space-y-4">
          {/* Show all categories in scrollable grid */}
          {CATEGORIES.length > 7 && (
            <div className="grid grid-cols-5 gap-1">
              {CATEGORIES.slice(7).map((cat) => (
                <button key={cat.id} onClick={() => handleChangeCategory(cat.id)}
                  className={`flex flex-col items-center gap-0.5 p-1.5 rounded-lg text-xs transition-colors ${category === cat.id ? 'bg-green-50 text-green-700 border border-green-200' : 'hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]'}`}>
                  <span className="text-sm">{cat.icon}</span>
                  <span className="text-[10px] text-center leading-tight">{cat.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Conversion card */}
          <div className="bg-[var(--bg-secondary)] rounded-2xl border border-[var(--border)] overflow-hidden shadow-sm">
            {/* From */}
            <div className="p-3 border-b border-[var(--border)]">
              <label className="text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wide mb-1.5 block">From</label>
              <div className="flex gap-2">
                <input type="number" value={inputValue} onChange={(e) => setInputValue(e.target.value)}
                  className="flex-1 h-11 px-3 text-xl font-semibold bg-transparent border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-[var(--text-primary)]"
                  placeholder="0" />
                <select value={fromUnitId} onChange={(e) => setFromUnitId(e.target.value)}
                  className="w-32 h-11 px-2 text-sm bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-[var(--text-primary)]">
                  {unitOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
            </div>

            {/* Swap button */}
            <div className="relative flex justify-center py-0 border-b border-[var(--border)]">
              <button onClick={handleSwap}
                className="absolute -top-4 h-8 w-8 flex items-center justify-center rounded-full bg-green-500 text-white shadow-md hover:bg-green-600 transition-colors text-sm font-bold z-10">
                ⇅
              </button>
              <div className="h-0" />
            </div>

            {/* To */}
            <div className="p-3 pt-5">
              <label className="text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wide mb-1.5 block">To</label>
              <div className="flex gap-2">
                <div className="flex-1 h-11 px-3 text-xl font-bold bg-green-50 border border-green-200 rounded-xl flex items-center text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300">
                  {result || <span className="text-green-300 font-normal text-base">—</span>}
                </div>
                <select value={toUnitId} onChange={(e) => setToUnitId(e.target.value)}
                  className="w-32 h-11 px-2 text-sm bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-[var(--text-primary)]">
                  {unitOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Formula line */}
          {result && (
            <p className="text-center text-xs text-[var(--text-tertiary)]">
              1 {fromUnit?.symbol} = {roundTo(convert(1, fromUnitId, toUnitId, category), 6)} {toUnit?.symbol}
            </p>
          )}

          {/* Precision + actions */}
          <div className="flex items-center gap-3">
            <label className="text-xs text-[var(--text-secondary)] whitespace-nowrap">Precision</label>
            <input type="range" min={0} max={10} value={precision}
              onChange={(e) => setPrecision(Number(e.target.value))}
              className="flex-1 accent-green-500" />
            <span className="text-xs font-semibold text-[var(--text-primary)] w-5 text-center">{precision}</span>
          </div>

          <div className="flex gap-2">
            <button onClick={handleCopy} disabled={!result}
              className="flex-1 h-9 text-sm font-medium rounded-xl border-2 border-[var(--border)] hover:border-green-500 text-[var(--text-secondary)] hover:text-green-600 transition-colors disabled:opacity-40">
              Copy
            </button>
            <button onClick={handleSaveHistory} disabled={!result}
              className="flex-1 h-9 text-sm font-semibold rounded-xl bg-green-500 text-white hover:bg-green-600 transition-colors shadow-sm disabled:opacity-40">
              Save to History
            </button>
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
                const fU = cat?.units.find((u) => u.id === entry.fromUnit)
                const tU = cat?.units.find((u) => u.id === entry.toUnit)
                return (
                  <div key={entry.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] hover:border-green-300 transition-colors">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{cat?.icon}</span>
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {entry.fromValue} {fU?.symbol} → {roundTo(entry.toValue, 4)} {tU?.symbol}
                        </p>
                        <p className="text-xs text-[var(--text-tertiary)]">{cat?.label} · {new Date(entry.timestamp).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <button onClick={() => copyToClipboard(`${entry.fromValue} ${fU?.symbol} = ${roundTo(entry.toValue, 4)} ${tU?.symbol}`).then(() => show('Copied!', 'success'))}
                      className="text-xs text-[var(--text-tertiary)] hover:text-green-600 transition-colors px-2 py-1 rounded-lg hover:bg-green-50">
                      Copy
                    </button>
                  </div>
                )
              })}
              <button onClick={async () => { setHistory([]); const data = await loadData(); await saveData({ ...data, history: [] }); show('History cleared', 'info') }}
                className="w-full h-8 text-xs text-red-500 hover:bg-red-50 rounded-xl transition-colors mt-2">
                Clear All History
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
