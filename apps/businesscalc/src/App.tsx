import React, { useState } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { Button, Tabs, TabList, Tab, TabPanel, Badge } from '@bu/ui'
import { copyToClipboard } from '@bu/utils'
import {
  calcGST, calcProfit, calcROI, calcROAS, calcBreakEven,
  calcDiscount, calcMarkup, calcCommission, calcPercentage, GST_RATES,
} from './calculations'

function Num({ label, value, prefix = '' }: { label: string; value: number | string; prefix?: string }) {
  const display = typeof value === 'number' ? (isNaN(value as number) ? '—' : (value as number).toFixed(2)) : value
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg p-2.5">
      <div className="text-xs text-[var(--text-secondary)]">{label}</div>
      <div className="text-sm font-semibold text-[var(--accent)] mt-0.5">{prefix}{display}</div>
    </div>
  )
}

function NInput({ label, value, onChange, placeholder = '0' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-[var(--text-secondary)]">{label}</label>
      <input type="number" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="h-8 px-2.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]" />
    </div>
  )
}

function GSTCalc() {
  const { show } = useToast()
  const [amount, setAmount] = useState('')
  const [rate, setRate] = useState('18')
  const [inclusive, setInclusive] = useState(false)
  const a = parseFloat(amount)
  const r = parseFloat(rate)
  const result = !isNaN(a) && !isNaN(r) && a > 0 ? calcGST(a, r, inclusive) : null

  return (
    <div className="space-y-3">
      <NInput label="Amount (₹)" value={amount} onChange={setAmount} />
      <div className="flex flex-col gap-1">
        <label className="text-xs text-[var(--text-secondary)]">GST Rate</label>
        <div className="flex gap-1 flex-wrap">
          {[...GST_RATES, 'custom'].map((rt) => (
            <button key={String(rt)} onClick={() => rt !== 'custom' && setRate(String(rt))}
              className={`px-2 py-1 text-xs rounded-md border transition-colors ${rate === String(rt) ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)]'}`}>
              {rt === 'custom' ? 'Custom' : `${rt}%`}
            </button>
          ))}
        </div>
        <input type="number" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="Custom rate"
          className="h-7 px-2.5 text-xs bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--accent)] text-[var(--text-primary)]" />
      </div>
      <div className="flex gap-2">
        {(['Exclusive', 'Inclusive'] as const).map((label, i) => (
          <button key={label} onClick={() => setInclusive(i === 1)}
            className={`flex-1 h-8 text-xs rounded-lg border transition-colors ${inclusive === (i === 1) ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-secondary)]'}`}>
            {label}
          </button>
        ))}
      </div>
      {result && (
        <div className="grid grid-cols-3 gap-2">
          <Num label="Taxable" value={result.taxable} prefix="₹" />
          <Num label="GST" value={result.gst} prefix="₹" />
          <Num label="Total" value={result.total} prefix="₹" />
        </div>
      )}
      {result && (
        <Button size="sm" variant="secondary" className="w-full"
          onClick={async () => {
            await copyToClipboard(`Taxable: ₹${result.taxable} | GST: ₹${result.gst} | Total: ₹${result.total}`)
            show('Copied!', 'success')
          }}>Copy Result</Button>
      )}
    </div>
  )
}

function ProfitCalc() {
  const { show } = useToast()
  const [rev, setRev] = useState('')
  const [cost, setCost] = useState('')
  const r = parseFloat(rev); const c = parseFloat(cost)
  const result = !isNaN(r) && !isNaN(c) ? calcProfit(r, c) : null
  return (
    <div className="space-y-3">
      <NInput label="Revenue" value={rev} onChange={setRev} />
      <NInput label="Cost" value={cost} onChange={setCost} />
      {result && (
        <div className="grid grid-cols-3 gap-2">
          <Num label="Profit" value={result.profit} />
          <Num label="Margin %" value={result.margin} />
          <Num label="Markup %" value={result.markup} />
        </div>
      )}
      {result && <Button size="sm" variant="secondary" className="w-full" onClick={async () => { await copyToClipboard(`Profit: ${result.profit} | Margin: ${result.margin}% | Markup: ${result.markup}%`); show('Copied!') }}>Copy</Button>}
    </div>
  )
}

function ROICalc() {
  const { show } = useToast()
  const [gain, setGain] = useState('')
  const [invest, setInvest] = useState('')
  const roi = !isNaN(parseFloat(gain)) && !isNaN(parseFloat(invest)) ? calcROI(parseFloat(gain), parseFloat(invest)) : null
  return (
    <div className="space-y-3">
      <NInput label="Return / Revenue" value={gain} onChange={setGain} />
      <NInput label="Investment / Cost" value={invest} onChange={setInvest} />
      {roi !== null && <Num label="ROI %" value={roi} />}
      {roi !== null && <Button size="sm" variant="secondary" className="w-full" onClick={async () => { await copyToClipboard(`ROI: ${roi}%`); show('Copied!') }}>Copy</Button>}
    </div>
  )
}

function ROASCalc() {
  const { show } = useToast()
  const [rev, setRev] = useState('')
  const [spend, setSpend] = useState('')
  const roas = !isNaN(parseFloat(rev)) && !isNaN(parseFloat(spend)) ? calcROAS(parseFloat(rev), parseFloat(spend)) : null
  return (
    <div className="space-y-3">
      <NInput label="Revenue from Ads" value={rev} onChange={setRev} />
      <NInput label="Ad Spend" value={spend} onChange={setSpend} />
      {roas !== null && <Num label="ROAS (×)" value={roas} />}
      {roas !== null && <Button size="sm" variant="secondary" className="w-full" onClick={async () => { await copyToClipboard(`ROAS: ${roas}x`); show('Copied!') }}>Copy</Button>}
    </div>
  )
}

function BreakEvenCalc() {
  const [fixed, setFixed] = useState('')
  const [price, setPrice] = useState('')
  const [varCost, setVarCost] = useState('')
  const result = !isNaN(parseFloat(fixed)) && !isNaN(parseFloat(price)) && !isNaN(parseFloat(varCost))
    ? calcBreakEven(parseFloat(fixed), parseFloat(price), parseFloat(varCost)) : null
  return (
    <div className="space-y-3">
      <NInput label="Fixed Costs" value={fixed} onChange={setFixed} />
      <NInput label="Price per Unit" value={price} onChange={setPrice} />
      <NInput label="Variable Cost per Unit" value={varCost} onChange={setVarCost} />
      {result !== null && <Num label="Break-Even Units" value={isNaN(result) ? 'N/A' : result} />}
    </div>
  )
}

function DiscountCalc() {
  const [orig, setOrig] = useState('')
  const [pct, setPct] = useState('')
  const r = !isNaN(parseFloat(orig)) && !isNaN(parseFloat(pct)) ? calcDiscount(parseFloat(orig), parseFloat(pct)) : null
  return (
    <div className="space-y-3">
      <NInput label="Original Price" value={orig} onChange={setOrig} />
      <NInput label="Discount %" value={pct} onChange={setPct} />
      {r && <div className="grid grid-cols-2 gap-2"><Num label="Discounted" value={r.discounted} /><Num label="Savings" value={r.savings} /></div>}
    </div>
  )
}

function PercentCalc() {
  const [val, setVal] = useState('')
  const [total, setTotal] = useState('')
  const r = !isNaN(parseFloat(val)) && !isNaN(parseFloat(total)) ? calcPercentage(parseFloat(val), parseFloat(total)) : null
  return (
    <div className="space-y-3">
      <NInput label="Value" value={val} onChange={setVal} />
      <NInput label="Total" value={total} onChange={setTotal} />
      {r !== null && <Num label="Percentage %" value={r} />}
    </div>
  )
}

function CommissionCalc() {
  const [rev, setRev] = useState('')
  const [rate, setRate] = useState('')
  const r = !isNaN(parseFloat(rev)) && !isNaN(parseFloat(rate)) ? calcCommission(parseFloat(rev), parseFloat(rate)) : null
  return (
    <div className="space-y-3">
      <NInput label="Revenue / Sale" value={rev} onChange={setRev} />
      <NInput label="Commission Rate %" value={rate} onChange={setRate} />
      {r !== null && <Num label="Commission" value={r} />}
    </div>
  )
}

const CALCS = [
  { id: 'gst', label: 'GST', component: GSTCalc },
  { id: 'profit', label: 'Profit', component: ProfitCalc },
  { id: 'roi', label: 'ROI', component: ROICalc },
  { id: 'roas', label: 'ROAS', component: ROASCalc },
  { id: 'breakeven', label: 'Break-Even', component: BreakEvenCalc },
  { id: 'discount', label: 'Discount', component: DiscountCalc },
  { id: 'percent', label: 'Percent %', component: PercentCalc },
  { id: 'commission', label: 'Commission', component: CommissionCalc },
]

function AppInner() {
  const [active, setActive] = useState('gst')
  const ActiveComp = CALCS.find((c) => c.id === active)?.component ?? GSTCalc

  return (
    <div className="flex flex-col bg-[var(--bg-primary)]" style={{ width: 400, minHeight: 460 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--border)]">
        <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>B</div>
        <span className="text-sm font-semibold text-[var(--text-primary)]">BusinessCalc</span>
        <Badge variant="accent" className="ml-auto">Financial</Badge>
      </div>

      <div className="flex gap-1 p-2 overflow-x-auto border-b border-[var(--border)] flex-wrap">
        {CALCS.map((c) => (
          <button key={c.id} onClick={() => setActive(c.id)}
            className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap transition-colors ${active === c.id ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <ActiveComp />
      </div>

      <div className="px-4 py-2 border-t border-[var(--border)]">
        <p className="text-[10px] text-[var(--text-tertiary)]">For informational purposes only. Not financial or tax advice.</p>
      </div>
    </div>
  )
}

export default function App() {
  return <ToastProvider><AppInner /></ToastProvider>
}
