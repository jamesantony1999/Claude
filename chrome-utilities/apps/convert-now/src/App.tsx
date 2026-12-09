import React, { useState, useCallback, useEffect } from 'react'
import { EmptyState, useToast } from '@chrome-utils/ui'
import { CATEGORIES, convert, type Category } from './conversions'
import { copyToClipboard, roundTo } from '@chrome-utils/utilities'

interface HistoryEntry {
  id: string; fromValue: number; fromUnit: string; toValue: number; toUnit: string; category: Category; timestamp: number
}
interface StoredData {
  lastCategory: Category; lastFromUnit: Record<string, string>; lastToUnit: Record<string, string>; history: HistoryEntry[]; precision: number
}
const STORAGE_KEY = 'convertnow-data'
const DEFAULT: StoredData = { lastCategory: 'length', lastFromUnit: {}, lastToUnit: {}, history: [], precision: 4 }

async function loadData(): Promise<StoredData> {
  if (typeof chrome === 'undefined' || !chrome.storage) return DEFAULT
  const r = await chrome.storage.local.get(STORAGE_KEY)
  return (r[STORAGE_KEY] as StoredData) ?? DEFAULT
}
async function saveData(data: StoredData) {
  if (typeof chrome === 'undefined' || !chrome.storage) return
  await chrome.storage.local.set({ [STORAGE_KEY]: data })
}

const BLUE = '#2563EB'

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
  const unitOptions = catDef.units.map((u) => ({ value: u.id, label: u.label, symbol: u.symbol }))

  const computeResult = useCallback(() => {
    const num = parseFloat(inputValue)
    if (isNaN(num)) { setResult(''); return }
    const r = convert(num, fromUnitId, toUnitId, category)
    setResult(isNaN(r) ? 'Error' : roundTo(r, precision).toString())
  }, [inputValue, fromUnitId, toUnitId, category, precision])

  useEffect(() => { if (loaded) computeResult() }, [inputValue, fromUnitId, toUnitId, category, precision, loaded, computeResult])

  async function handleSwap() {
    const old = fromUnitId; setFromUnitId(toUnitId); setToUnitId(old); setInputValue(result || '0')
  }
  async function handleCopy() {
    if (!result) return
    const fU = catDef.units.find((u) => u.id === fromUnitId)
    const tU = catDef.units.find((u) => u.id === toUnitId)
    const ok = await copyToClipboard(`${inputValue} ${fU?.symbol} = ${result} ${tU?.symbol}`)
    show(ok ? 'Copied!' : 'Copy failed', ok ? 'success' : 'error')
  }
  async function handleSaveHistory() {
    const num = parseFloat(inputValue); if (isNaN(num) || !result) return
    const entry: HistoryEntry = { id: `${Date.now()}`, fromValue: num, fromUnit: fromUnitId, toValue: parseFloat(result), toUnit: toUnitId, category, timestamp: Date.now() }
    const newHistory = [entry, ...history].slice(0, 50)
    setHistory(newHistory)
    const data = await loadData(); await saveData({ ...data, history: newHistory })
    show('Saved to history', 'success')
  }
  async function handleChangeCategory(cat: Category) {
    setCategory(cat)
    const def = CATEGORIES.find((c) => c.id === cat)!
    const data = await loadData()
    setFromUnitId(data.lastFromUnit[cat] ?? def.units[0].id)
    setToUnitId(data.lastToUnit[cat] ?? def.units[1]?.id ?? def.units[0].id)
    await saveData({ ...data, lastCategory: cat })
  }

  const fromUnit = catDef.units.find((u) => u.id === fromUnitId)
  const toUnit = catDef.units.find((u) => u.id === toUnitId)
  const TABS = [{ id: 'convert', label: 'Convert' }, { id: 'history', label: 'History' }] as const

  return (
    <div style={{ width: 380, background: '#fff', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '10px 14px 0', borderBottom: '1px solid #E8ECF4' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: BLUE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 128 128" fill="none">
              <g stroke="white" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
                <line x1="30" y1="48" x2="98" y2="48"/>
                <polyline points="82,34 98,48 82,62"/>
                <line x1="98" y1="80" x2="30" y2="80"/>
                <polyline points="46,66 30,80 46,94"/>
              </g>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>ConvertNow</div>
            <div style={{ fontSize: 11, color: '#6B7280' }}>Unit Converter</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 0 }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ flex: 1, height: 34, fontSize: 13, fontWeight: tab === t.id ? 600 : 400, color: tab === t.id ? BLUE : '#6B7280', background: 'none', border: 'none', cursor: 'pointer', borderBottom: tab === t.id ? `2px solid ${BLUE}` : '2px solid transparent', transition: 'all .15s' }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'convert' ? (
        <div style={{ flex: 1, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Category grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 5 }}>
            {CATEGORIES.slice(0, 10).map((cat) => (
              <button key={cat.id} onClick={() => handleChangeCategory(cat.id)}
                style={{ padding: '6px 3px', borderRadius: 7, border: `1.5px solid ${category === cat.id ? BLUE : '#E8ECF4'}`, background: category === cat.id ? '#EBF3FF' : '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <span style={{ fontSize: 16 }}>{cat.icon}</span>
                <span style={{ fontSize: 9, color: category === cat.id ? BLUE : '#6B7280', fontWeight: category === cat.id ? 600 : 400, textAlign: 'center', lineHeight: 1.2 }}>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* From / To converter */}
          <div style={{ background: '#F8FAFC', borderRadius: 10, border: '1px solid #E8ECF4', overflow: 'hidden' }}>
            <div style={{ padding: '8px 12px', borderBottom: '1px solid #E8ECF4' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5 }}>From</div>
                <select value={fromUnitId} onChange={(e) => setFromUnitId(e.target.value)}
                  style={{ width: 180, height: 28, padding: '0 8px', fontSize: 12, border: '1.5px solid #E8ECF4', borderRadius: 6, background: '#fff', color: '#374151', outline: 'none' }}>
                  {unitOptions.map((o) => <option key={o.value} value={o.value}>{o.label} ({o.symbol})</option>)}
                </select>
              </div>
              <input type="number" value={inputValue} onChange={(e) => setInputValue(e.target.value)}
                style={{ width: '100%', height: 40, padding: '0 12px', fontSize: 22, fontWeight: 700, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#fff', outline: 'none', color: '#111827' }} />
            </div>

            {/* Swap */}
            <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
              <button onClick={handleSwap}
                style={{ width: 30, height: 30, borderRadius: '50%', background: BLUE, color: '#fff', border: 'none', cursor: 'pointer', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '-1px 0', zIndex: 1, position: 'relative' }}>
                ↕
              </button>
            </div>

            {/* To */}
            <div style={{ padding: '8px 12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: .5 }}>To</div>
                <select value={toUnitId} onChange={(e) => setToUnitId(e.target.value)}
                  style={{ width: 180, height: 28, padding: '0 8px', fontSize: 12, border: '1.5px solid #E8ECF4', borderRadius: 6, background: '#fff', color: '#374151', outline: 'none' }}>
                  {unitOptions.map((o) => <option key={o.value} value={o.value}>{o.label} ({o.symbol})</option>)}
                </select>
              </div>
              <div style={{ width: '100%', height: 40, padding: '0 12px', fontSize: 22, fontWeight: 700, border: '1.5px solid #BFDBFE', borderRadius: 8, background: '#EBF3FF', display: 'flex', alignItems: 'center', color: BLUE }}>
                {result || <span style={{ color: '#93C5FD', fontWeight: 400, fontSize: 16 }}>—</span>}
              </div>
            </div>
          </div>

          {result && (
            <div style={{ textAlign: 'center', fontSize: 11, color: '#9CA3AF' }}>
              1 {fromUnit?.symbol} = {roundTo(convert(1, fromUnitId, toUnitId, category), 6)} {toUnit?.symbol}
            </div>
          )}

          {/* Precision */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: '#6B7280', whiteSpace: 'nowrap' }}>Precision: {precision}</span>
            <input type="range" min={0} max={10} value={precision} onChange={(e) => setPrecision(Number(e.target.value))} style={{ flex: 1, accentColor: BLUE }} />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleCopy} disabled={!result}
              style={{ flex: 1, height: 36, fontSize: 13, fontWeight: 500, border: `1.5px solid ${BLUE}`, borderRadius: 8, background: '#fff', color: BLUE, cursor: result ? 'pointer' : 'not-allowed', opacity: result ? 1 : .4 }}>
              Copy
            </button>
            <button onClick={handleSaveHistory} disabled={!result}
              style={{ flex: 2, height: 36, fontSize: 13, fontWeight: 600, border: 'none', borderRadius: 8, background: result ? BLUE : '#D1D5DB', color: '#fff', cursor: result ? 'pointer' : 'not-allowed' }}>
              Save to History
            </button>
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
          {history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 14px', color: '#9CA3AF' }}>
              <div style={{ fontSize: 30, marginBottom: 8 }}>📋</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#6B7280' }}>No history yet</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>Save conversions to see them here.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {history.map((entry) => {
                const cat = CATEGORIES.find((c) => c.id === entry.category)
                const fU = cat?.units.find((u) => u.id === entry.fromUnit)
                const tU = cat?.units.find((u) => u.id === entry.toUnit)
                return (
                  <div key={entry.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 8, background: '#F8FAFC', border: '1px solid #E8ECF4' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 16 }}>{cat?.icon}</span>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#111827' }}>{entry.fromValue} {fU?.symbol} → {roundTo(entry.toValue, 4)} {tU?.symbol}</div>
                        <div style={{ fontSize: 10, color: '#9CA3AF' }}>{cat?.label} · {new Date(entry.timestamp).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <button onClick={() => copyToClipboard(`${entry.fromValue} ${fU?.symbol} = ${roundTo(entry.toValue, 4)} ${tU?.symbol}`).then(() => show('Copied!', 'success'))}
                      style={{ fontSize: 11, color: BLUE, background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: 6, fontWeight: 500 }}>
                      Copy
                    </button>
                  </div>
                )
              })}
              <button onClick={async () => { setHistory([]); const d = await loadData(); await saveData({ ...d, history: [] }); show('Cleared', 'info') }}
                style={{ marginTop: 4, height: 32, fontSize: 12, color: '#EF4444', background: 'none', border: '1px solid #FEE2E2', borderRadius: 8, cursor: 'pointer' }}>
                Clear All History
              </button>
            </div>
          )}
        </div>
      )}
      <a
        href="https://buymeacoffee.com/jamesantony"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 8, margin: '6px 14px 10px', padding: '9px 0', borderRadius: 10,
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
