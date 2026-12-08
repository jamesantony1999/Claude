import React, { useState } from 'react'
import { ToastProvider, useToast } from '@bu/hooks'
import { copyToClipboard } from '@bu/utils'

const BLUE = '#2563EB'
const S = { w: 400, minH: 480, bg: '#fff', font: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif' }

function fmt(n: number, d = 2) { return isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—' }

function NInput({ label, value, onChange, pre = '', suf = '' }: { label: string; value: string; onChange: (v: string) => void; pre?: string; suf?: string }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>{label}</div>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {pre && <span style={{ position: 'absolute', left: 10, fontSize: 13, color: '#9CA3AF' }}>{pre}</span>}
        <input type="number" value={value} onChange={(e) => onChange(e.target.value)}
          style={{ width: '100%', height: 38, padding: pre ? '0 12px 0 24px' : suf ? '0 24px 0 12px' : '0 12px', fontSize: 14, border: '1.5px solid #E8ECF4', borderRadius: 8, background: '#F8FAFC', outline: 'none', color: '#111827', boxSizing: 'border-box' }} />
        {suf && <span style={{ position: 'absolute', right: 10, fontSize: 13, color: '#9CA3AF' }}>{suf}</span>}
      </div>
    </div>
  )
}

function ResultCard({ rows, onCopy }: { rows: [string, string, boolean?][]; onCopy: () => void }) {
  return (
    <div style={{ background: '#F0F7FF', border: '1px solid #BFDBFE', borderRadius: 10, overflow: 'hidden', marginBottom: 10 }}>
      {rows.map(([label, value, highlight], i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 14px', borderBottom: i < rows.length - 1 ? '1px solid #DBEAFE' : 'none' }}>
          <span style={{ fontSize: 12, color: '#6B7280' }}>{label}</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: highlight ? BLUE : '#111827' }}>{value}</span>
        </div>
      ))}
      <button onClick={onCopy} style={{ width: '100%', height: 36, fontSize: 12, fontWeight: 600, background: '#fff', border: 'none', borderTop: '1px solid #DBEAFE', color: BLUE, cursor: 'pointer' }}>
        Copy Result
      </button>
    </div>
  )
}

function GSTCalc() {
  const { show } = useToast()
  const [amount, setAmount] = useState(''); const [rate, setRate] = useState('18'); const [mode, setMode] = useState<'exclusive'|'inclusive'>('exclusive')
  const a = parseFloat(amount)||0, r = parseFloat(rate)||0
  const gst = mode==='exclusive' ? a*r/100 : a-a/(1+r/100)
  const base = mode==='exclusive' ? a : a/(1+r/100)
  const total = mode==='exclusive' ? a+gst : a
  return (
    <div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {(['exclusive','inclusive'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} style={{ flex: 1, height: 32, fontSize: 12, fontWeight: 500, border: `1.5px solid ${mode===m ? BLUE : '#E8ECF4'}`, borderRadius: 8, background: mode===m ? '#EBF3FF' : '#fff', color: mode===m ? BLUE : '#6B7280', cursor: 'pointer', textTransform: 'capitalize' }}>GST {m}</button>
        ))}
      </div>
      <NInput label="Amount (₹)" value={amount} onChange={setAmount} pre="₹" />
      <NInput label="GST Rate" value={rate} onChange={setRate} suf="%" />
      <ResultCard rows={[['Base Amount', `₹${fmt(base)}`], ['GST Amount', `₹${fmt(gst)}`, true], ['Total Amount', `₹${fmt(total)}`]]}
        onCopy={() => copyToClipboard(`Base: ₹${fmt(base)} | GST: ₹${fmt(gst)} | Total: ₹${fmt(total)}`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}
function ProfitCalc() {
  const { show } = useToast()
  const [cost, setCost] = useState(''); const [rev, setRev] = useState('')
  const c=parseFloat(cost)||0, r=parseFloat(rev)||0, profit=r-c, margin=r>0?(profit/r)*100:0, markup=c>0?(profit/c)*100:0
  return (
    <div>
      <NInput label="Cost Price (₹)" value={cost} onChange={setCost} pre="₹" />
      <NInput label="Selling Price (₹)" value={rev} onChange={setRev} pre="₹" />
      <ResultCard rows={[['Profit / Loss', `₹${fmt(Math.abs(profit))}`], ['Profit Margin', `${fmt(margin)}%`, true], ['Markup %', `${fmt(markup)}%`]]}
        onCopy={() => copyToClipboard(`Profit: ₹${fmt(profit)} | Margin: ${fmt(margin)}%`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}
function ROICalc() {
  const { show } = useToast()
  const [inv, setInv] = useState(''); const [ret, setRet] = useState('')
  const i=parseFloat(inv)||0, r=parseFloat(ret)||0, roi=i>0?((r-i)/i)*100:0, net=r-i
  return (
    <div>
      <NInput label="Amount Invested (₹)" value={inv} onChange={setInv} pre="₹" />
      <NInput label="Total Returns (₹)" value={ret} onChange={setRet} pre="₹" />
      <ResultCard rows={[['Net Gain / Loss', `₹${fmt(Math.abs(net))}`], ['ROI', `${fmt(roi)}%`, true]]}
        onCopy={() => copyToClipboard(`Net: ₹${fmt(net)} | ROI: ${fmt(roi)}%`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}
function ROASCalc() {
  const { show } = useToast()
  const [spend, setSpend] = useState(''); const [rev, setRev] = useState('')
  const s=parseFloat(spend)||0, r=parseFloat(rev)||0, roas=s>0?r/s:0
  return (
    <div>
      <NInput label="Ad Spend (₹)" value={spend} onChange={setSpend} pre="₹" />
      <NInput label="Revenue Generated (₹)" value={rev} onChange={setRev} pre="₹" />
      <ResultCard rows={[['ROAS', `${fmt(roas, 2)}x`, true], ['For every ₹1 spent', `₹${fmt(roas)} returned`]]}
        onCopy={() => copyToClipboard(`ROAS: ${fmt(roas, 2)}x`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}
function BreakEvenCalc() {
  const { show } = useToast()
  const [fc, setFc] = useState(''); const [vc, setVc] = useState(''); const [p, setP] = useState('')
  const fv=parseFloat(fc)||0, vv=parseFloat(vc)||0, pv=parseFloat(p)||0
  const contrib=pv-vv, units=contrib>0?Math.ceil(fv/contrib):Infinity, rev=isFinite(units)?units*pv:Infinity
  return (
    <div>
      <NInput label="Fixed Costs (₹)" value={fc} onChange={setFc} pre="₹" />
      <NInput label="Variable Cost per Unit (₹)" value={vc} onChange={setVc} pre="₹" />
      <NInput label="Selling Price per Unit (₹)" value={p} onChange={setP} pre="₹" />
      <ResultCard rows={[['Contribution Margin', `₹${fmt(contrib)}`], ['Break-even Units', isFinite(units)?units.toLocaleString():'—', true], ['Break-even Revenue', isFinite(rev)?`₹${fmt(rev)}`:'—']]}
        onCopy={() => copyToClipboard(`Break-even: ${isFinite(units)?units:'—'} units`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}
function DiscountCalc() {
  const { show } = useToast()
  const [orig, setOrig] = useState(''); const [disc, setDisc] = useState('')
  const o=parseFloat(orig)||0, d=parseFloat(disc)||0, saved=o*d/100, final=o-saved
  return (
    <div>
      <NInput label="Original Price (₹)" value={orig} onChange={setOrig} pre="₹" />
      <NInput label="Discount" value={disc} onChange={setDisc} suf="%" />
      <ResultCard rows={[['Amount Saved', `₹${fmt(saved)}`], ['Final Price', `₹${fmt(final)}`, true]]}
        onCopy={() => copyToClipboard(`Saved: ₹${fmt(saved)} | Final: ₹${fmt(final)}`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}
function PercentCalc() {
  const { show } = useToast()
  const [part, setPart] = useState(''); const [total, setTotal] = useState('')
  const p=parseFloat(part)||0, t=parseFloat(total)||0, pct=t>0?(p/t)*100:0
  return (
    <div>
      <NInput label="Part / Value" value={part} onChange={setPart} />
      <NInput label="Total / Base" value={total} onChange={setTotal} />
      <ResultCard rows={[['Percentage', `${fmt(pct)}%`, true], [`${fmt(p)}% of ${fmt(t)}`, `= ${fmt(p*t/100)}`]]}
        onCopy={() => copyToClipboard(`${fmt(pct)}%`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}
function CommissionCalc() {
  const { show } = useToast()
  const [sv, setSv] = useState(''); const [rate, setRate] = useState('')
  const s=parseFloat(sv)||0, r=parseFloat(rate)||0, comm=s*r/100, net=s-comm
  return (
    <div>
      <NInput label="Sale Value (₹)" value={sv} onChange={setSv} pre="₹" />
      <NInput label="Commission Rate" value={rate} onChange={setRate} suf="%" />
      <ResultCard rows={[['Commission Earned', `₹${fmt(comm)}`, true], ['Net After Commission', `₹${fmt(net)}`]]}
        onCopy={() => copyToClipboard(`Commission: ₹${fmt(comm)} | Net: ₹${fmt(net)}`).then(() => show('Copied!', 'success'))} />
    </div>
  )
}

const TABS = [
  { id: 'gst', label: 'GST', icon: '🧾', C: GSTCalc },
  { id: 'profit', label: 'Profit', icon: '📈', C: ProfitCalc },
  { id: 'roi', label: 'ROI', icon: '💰', C: ROICalc },
  { id: 'roas', label: 'ROAS', icon: '📢', C: ROASCalc },
  { id: 'break', label: 'Break-Even', icon: '⚖️', C: BreakEvenCalc },
  { id: 'disc', label: 'Discount', icon: '🏷️', C: DiscountCalc },
  { id: 'pct', label: 'Percent', icon: '➗', C: PercentCalc },
  { id: 'comm', label: 'Commission', icon: '🤝', C: CommissionCalc },
]

function AppInner() {
  const [active, setActive] = useState(0)
  const Comp = TABS[active].C
  return (
    <div style={{ width: S.w, minHeight: S.minH, background: S.bg, fontFamily: S.font, display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 0', borderBottom: '1px solid #E8ECF4' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EBF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🧮</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>BusinessCalc</div>
            <div style={{ fontSize: 11, color: '#6B7280' }}>8 Business Calculators</div>
          </div>
        </div>
        {/* Tab scroll */}
        <div style={{ display: 'flex', overflowX: 'auto', gap: 2, paddingBottom: 1 }}>
          {TABS.map((t, i) => (
            <button key={t.id} onClick={() => setActive(i)}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '6px 10px', border: 'none', background: 'none', cursor: 'pointer', borderBottom: active===i ? `2px solid ${BLUE}` : '2px solid transparent', color: active===i ? BLUE : '#6B7280', whiteSpace: 'nowrap', flexShrink: 0, minWidth: 56 }}>
              <span style={{ fontSize: 16 }}>{t.icon}</span>
              <span style={{ fontSize: 11, fontWeight: active===i ? 600 : 400 }}>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, padding: 16, overflowY: 'auto' }}>
        <Comp />
      </div>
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
