import React, { useState } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, Tabs, TabList, Tab, TabPanel, Badge } from '@bu/ui'
import { copyToClipboard } from '@bu/utils'

// ── shared helpers ──────────────────────────────────────────────────────────

function fmt(n: number, decimals = 2) {
  if (!isFinite(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function Num({ value, prefix = '', suffix = '', highlight = false }: { value: number | string; prefix?: string; suffix?: string; highlight?: boolean }) {
  const display = typeof value === 'number' ? (isFinite(value) ? `${prefix}${fmt(value)}${suffix}` : '—') : value
  return (
    <span className={`font-semibold tabular-nums ${highlight ? 'text-violet-600 dark:text-violet-400' : 'text-[var(--text-primary)]'}`}>
      {display}
    </span>
  )
}

function NInput({ label, value, onChange, prefix = '', suffix = '' }: { label: string; value: string; onChange: (v: string) => void; prefix?: string; suffix?: string }) {
  return (
    <div>
      <label className="text-xs font-medium text-[var(--text-secondary)] mb-1 block">{label}</label>
      <div className="relative flex items-center">
        {prefix && <span className="absolute left-3 text-sm text-[var(--text-tertiary)]">{prefix}</span>}
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full h-9 text-sm bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 text-[var(--text-primary)] ${prefix ? 'pl-7 pr-3' : suffix ? 'pl-3 pr-7' : 'px-3'}`}
        />
        {suffix && <span className="absolute right-3 text-sm text-[var(--text-tertiary)]">{suffix}</span>}
      </div>
    </div>
  )
}

function ResultRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-[var(--border)] last:border-0">
      <span className="text-xs text-[var(--text-secondary)]">{label}</span>
      <span className="text-sm font-semibold text-[var(--text-primary)]">{value}</span>
    </div>
  )
}

// ── calculators ─────────────────────────────────────────────────────────────

function GSTCalc() {
  const { show } = useToast()
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('18')
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive')
  const a = parseFloat(amount) || 0
  const r = parseFloat(rate) || 0
  const gst = mode === 'exclusive' ? (a * r) / 100 : a - a / (1 + r / 100)
  const base = mode === 'exclusive' ? a : a / (1 + r / 100)
  const total = mode === 'exclusive' ? a + gst : a

  return (
    <div className="space-y-3">
      <div className="flex gap-1 p-0.5 bg-[var(--bg-secondary)] rounded-lg">
        {(['exclusive', 'inclusive'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={`flex-1 h-7 text-xs font-medium rounded-md capitalize transition-all ${mode === m ? 'bg-white dark:bg-[var(--bg-primary)] text-violet-600 shadow-sm' : 'text-[var(--text-secondary)]'}`}>
            GST {m}
          </button>
        ))}
      </div>
      <NInput label="Amount (₹)" value={amount} onChange={setAmount} prefix="₹" />
      <NInput label="GST Rate" value={rate} onChange={setRate} suffix="%" />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="Base Amount" value={`₹${fmt(base)}`} />
        <ResultRow label="GST Amount" value={<span className="text-violet-600">₹{fmt(gst)}</span>} />
        <ResultRow label="Total Amount" value={`₹${fmt(total)}`} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`Base: ₹${fmt(base)} | GST: ₹${fmt(gst)} | Total: ₹${fmt(total)}`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

function ProfitCalc() {
  const { show } = useToast()
  const [cost, setCost] = useState('')
  const [revenue, setRevenue] = useState('')
  const c = parseFloat(cost) || 0
  const r = parseFloat(revenue) || 0
  const profit = r - c
  const margin = r > 0 ? (profit / r) * 100 : 0
  const markup = c > 0 ? (profit / c) * 100 : 0

  return (
    <div className="space-y-3">
      <NInput label="Cost Price (₹)" value={cost} onChange={setCost} prefix="₹" />
      <NInput label="Selling Price (₹)" value={revenue} onChange={setRevenue} prefix="₹" />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="Profit / Loss" value={<span className={profit >= 0 ? 'text-green-600' : 'text-red-500'}>₹{fmt(Math.abs(profit))}</span>} />
        <ResultRow label="Profit Margin" value={`${fmt(margin)}%`} />
        <ResultRow label="Markup %" value={`${fmt(markup)}%`} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`Profit: ₹${fmt(profit)} | Margin: ${fmt(margin)}% | Markup: ${fmt(markup)}%`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

function ROICalc() {
  const { show } = useToast()
  const [invested, setInvested] = useState('')
  const [returns, setReturns] = useState('')
  const inv = parseFloat(invested) || 0
  const ret = parseFloat(returns) || 0
  const roi = inv > 0 ? ((ret - inv) / inv) * 100 : 0
  const net = ret - inv

  return (
    <div className="space-y-3">
      <NInput label="Amount Invested (₹)" value={invested} onChange={setInvested} prefix="₹" />
      <NInput label="Total Returns (₹)" value={returns} onChange={setReturns} prefix="₹" />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="Net Gain / Loss" value={<span className={net >= 0 ? 'text-green-600' : 'text-red-500'}>₹{fmt(Math.abs(net))}</span>} />
        <ResultRow label="ROI" value={<span className="text-violet-600 text-base font-bold">{fmt(roi)}%</span>} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`Net: ₹${fmt(net)} | ROI: ${fmt(roi)}%`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

function ROASCalc() {
  const { show } = useToast()
  const [spend, setSpend] = useState('')
  const [revenue, setRevenue] = useState('')
  const s = parseFloat(spend) || 0
  const r = parseFloat(revenue) || 0
  const roas = s > 0 ? r / s : 0
  const cpa = s > 0 ? s / (r / s) : 0

  return (
    <div className="space-y-3">
      <NInput label="Ad Spend (₹)" value={spend} onChange={setSpend} prefix="₹" />
      <NInput label="Revenue Generated (₹)" value={revenue} onChange={setRevenue} prefix="₹" />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="ROAS" value={<span className="text-violet-600 font-bold">{fmt(roas, 2)}x</span>} />
        <ResultRow label="For every ₹1 spent" value={`₹${fmt(roas)} returned`} />
        <ResultRow label="CPA (cost per conversion)" value={`₹${fmt(cpa)}`} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`ROAS: ${fmt(roas, 2)}x | CPA: ₹${fmt(cpa)}`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

function BreakEvenCalc() {
  const { show } = useToast()
  const [fixedCost, setFixedCost] = useState('')
  const [varCost, setVarCost] = useState('')
  const [price, setPrice] = useState('')
  const fc = parseFloat(fixedCost) || 0
  const vc = parseFloat(varCost) || 0
  const p = parseFloat(price) || 0
  const contribution = p - vc
  const units = contribution > 0 ? Math.ceil(fc / contribution) : Infinity
  const revenue = isFinite(units) ? units * p : Infinity

  return (
    <div className="space-y-3">
      <NInput label="Fixed Costs (₹)" value={fixedCost} onChange={setFixedCost} prefix="₹" />
      <NInput label="Variable Cost per Unit (₹)" value={varCost} onChange={setVarCost} prefix="₹" />
      <NInput label="Selling Price per Unit (₹)" value={price} onChange={setPrice} prefix="₹" />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="Contribution Margin" value={`₹${fmt(contribution)}`} />
        <ResultRow label="Break-even Units" value={<span className="text-violet-600 font-bold">{isFinite(units) ? units.toLocaleString() : '—'}</span>} />
        <ResultRow label="Break-even Revenue" value={`₹${isFinite(revenue) ? fmt(revenue) : '—'}`} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`Break-even: ${isFinite(units) ? units : '—'} units | Revenue: ₹${isFinite(revenue) ? fmt(revenue) : '—'}`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

function DiscountCalc() {
  const { show } = useToast()
  const [original, setOriginal] = useState('')
  const [discount, setDiscount] = useState('')
  const o = parseFloat(original) || 0
  const d = parseFloat(discount) || 0
  const saved = (o * d) / 100
  const final = o - saved

  return (
    <div className="space-y-3">
      <NInput label="Original Price (₹)" value={original} onChange={setOriginal} prefix="₹" />
      <NInput label="Discount" value={discount} onChange={setDiscount} suffix="%" />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="Amount Saved" value={<span className="text-green-600">₹{fmt(saved)}</span>} />
        <ResultRow label="Final Price" value={<span className="text-violet-600 font-bold">₹{fmt(final)}</span>} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`Saved: ₹${fmt(saved)} | Final: ₹${fmt(final)}`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

function PercentCalc() {
  const { show } = useToast()
  const [part, setPart] = useState('')
  const [total, setTotal] = useState('')
  const p = parseFloat(part) || 0
  const t = parseFloat(total) || 0
  const pct = t > 0 ? (p / t) * 100 : 0
  const valueOfPct = t * (p / 100)

  return (
    <div className="space-y-3">
      <NInput label="Part / Value" value={part} onChange={setPart} />
      <NInput label="Total / Base" value={total} onChange={setTotal} />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="Percentage" value={<span className="text-violet-600 font-bold">{fmt(pct)}%</span>} />
        <ResultRow label={`${fmt(p)}% of ${fmt(t)}`} value={`= ${fmt(valueOfPct)}`} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`${fmt(pct)}%`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

function CommissionCalc() {
  const { show } = useToast()
  const [saleValue, setSaleValue] = useState('')
  const [rate, setRate] = useState('')
  const sv = parseFloat(saleValue) || 0
  const r = parseFloat(rate) || 0
  const commission = (sv * r) / 100
  const net = sv - commission

  return (
    <div className="space-y-3">
      <NInput label="Sale Value (₹)" value={saleValue} onChange={setSaleValue} prefix="₹" />
      <NInput label="Commission Rate" value={rate} onChange={setRate} suffix="%" />
      <div className="bg-[var(--bg-secondary)] rounded-xl p-3 border border-[var(--border)]">
        <ResultRow label="Commission Earned" value={<span className="text-violet-600 font-bold">₹{fmt(commission)}</span>} />
        <ResultRow label="Net After Commission" value={`₹${fmt(net)}`} />
      </div>
      <Button size="sm" variant="secondary" fullWidth onClick={() => copyToClipboard(`Commission: ₹${fmt(commission)} | Net: ₹${fmt(net)}`).then(() => show('Copied!', 'success'))}>Copy Result</Button>
    </div>
  )
}

// ── tabs config ──────────────────────────────────────────────────────────────

const TABS = [
  { id: 'gst', label: 'GST', icon: '🧾', component: GSTCalc },
  { id: 'profit', label: 'Profit', icon: '📈', component: ProfitCalc },
  { id: 'roi', label: 'ROI', icon: '💰', component: ROICalc },
  { id: 'roas', label: 'ROAS', icon: '📢', component: ROASCalc },
  { id: 'breakeven', label: 'Break-even', icon: '⚖️', component: BreakEvenCalc },
  { id: 'discount', label: 'Discount', icon: '🏷️', component: DiscountCalc },
  { id: 'percent', label: 'Percent', icon: '➗', component: PercentCalc },
  { id: 'commission', label: 'Commission', icon: '🤝', component: CommissionCalc },
]

function AppInner() {
  const [activeTab, setActiveTab] = useState(0)
  const ActiveComp = TABS[activeTab].component

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 460 }}>
      {/* Gradient header */}
      <div style={{ background: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)' }} className="px-4 pt-4 pb-4">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-xl shadow-sm">🧮</div>
          <div>
            <h1 className="text-white font-bold text-base leading-tight">BusinessCalc</h1>
            <p className="text-violet-200 text-xs">8 business calculators</p>
          </div>
        </div>
        {/* Tab pills — scrollable */}
        <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-none">
          {TABS.map((t, i) => (
            <button key={t.id} onClick={() => setActiveTab(i)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs whitespace-nowrap flex-shrink-0 transition-all ${i === activeTab ? 'bg-white text-violet-700 font-semibold shadow-sm' : 'bg-white/15 text-white hover:bg-white/25'}`}>
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-y-auto">
        <ActiveComp />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  )
}
