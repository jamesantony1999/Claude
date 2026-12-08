import React, { useState, useEffect } from 'react'
import { useToast } from '@bu/hooks'
import { storageGet, storageSet } from '@bu/storage'

const BLUE = '#2563EB'

interface CityEntry { id: string; name: string; tz: string }

const ALL_CITIES = [
  {name:'New York',tz:'America/New_York',region:'Americas'},{name:'Los Angeles',tz:'America/Los_Angeles',region:'Americas'},
  {name:'Chicago',tz:'America/Chicago',region:'Americas'},{name:'Toronto',tz:'America/Toronto',region:'Americas'},
  {name:'São Paulo',tz:'America/Sao_Paulo',region:'Americas'},{name:'London',tz:'Europe/London',region:'Europe'},
  {name:'Paris',tz:'Europe/Paris',region:'Europe'},{name:'Berlin',tz:'Europe/Berlin',region:'Europe'},
  {name:'Amsterdam',tz:'Europe/Amsterdam',region:'Europe'},{name:'Istanbul',tz:'Europe/Istanbul',region:'Europe'},
  {name:'Moscow',tz:'Europe/Moscow',region:'Europe'},{name:'Dubai',tz:'Asia/Dubai',region:'Asia'},
  {name:'Mumbai',tz:'Asia/Kolkata',region:'Asia'},{name:'Bangkok',tz:'Asia/Bangkok',region:'Asia'},
  {name:'Singapore',tz:'Asia/Singapore',region:'Asia'},{name:'Hong Kong',tz:'Asia/Hong_Kong',region:'Asia'},
  {name:'Shanghai',tz:'Asia/Shanghai',region:'Asia'},{name:'Tokyo',tz:'Asia/Tokyo',region:'Asia'},
  {name:'Seoul',tz:'Asia/Seoul',region:'Asia'},{name:'Sydney',tz:'Australia/Sydney',region:'Oceania'},
  {name:'Melbourne',tz:'Australia/Melbourne',region:'Oceania'},{name:'Auckland',tz:'Pacific/Auckland',region:'Oceania'},
  {name:'Johannesburg',tz:'Africa/Johannesburg',region:'Africa'},{name:'Cairo',tz:'Africa/Cairo',region:'Africa'},
  {name:'Lagos',tz:'Africa/Lagos',region:'Africa'},{name:'Nairobi',tz:'Africa/Nairobi',region:'Africa'},
]
const DEFAULT_CITIES: CityEntry[] = [
  {id:'1',name:'New York',tz:'America/New_York'},{id:'2',name:'London',tz:'Europe/London'},{id:'3',name:'Tokyo',tz:'Asia/Tokyo'},
]

function fmtTime(tz: string, use24h: boolean, d=new Date()) {
  return d.toLocaleTimeString('en-US',{timeZone:tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:!use24h})
}
function fmtDate(tz: string, d=new Date()) {
  return d.toLocaleDateString('en-US',{timeZone:tz,weekday:'short',month:'short',day:'numeric'})
}
function getOffset(tz: string) {
  const d=new Date(), off=Math.round((new Date(d.toLocaleString('en-US',{timeZone:tz})).getTime()-new Date(d.toLocaleString('en-US')).getTime())/60000)
  const h=Math.floor(Math.abs(off)/60), m=Math.abs(off)%60
  return `UTC${off>=0?'+':'-'}${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
}
function getHour(tz: string, d=new Date()) { return parseInt(d.toLocaleString('en-US',{timeZone:tz,hour:'numeric',hour12:false}),10) }
function isDaytime(tz: string) { const h=getHour(tz); return h>=6&&h<20 }

export default function App() {
  const { show } = useToast()
  const [cities, setCitiesState] = useState<CityEntry[]>(DEFAULT_CITIES)
  const [use24h, setUse24h] = useState(false)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'clocks'|'add'|'meeting'>('clocks')
  const [tick, setTick] = useState(new Date())
  const [meetDate, setMeetDate] = useState(() => { const d=new Date(); d.setMinutes(0,0,0); return d.toISOString().slice(0,16) })
  const [meetTz, setMeetTz] = useState('America/New_York')

  useEffect(() => {
    storageGet<CityEntry[]>('tzb-cities').then((v)=>setCitiesState(v??DEFAULT_CITIES))
    storageGet<{use24h:boolean}>('tzb-settings').then((v)=>setUse24h(v?.use24h??false))
  }, [])
  useEffect(() => { const id=setInterval(()=>setTick(new Date()),1000); return ()=>clearInterval(id) }, [])

  function setCities(update: CityEntry[]|((p:CityEntry[])=>CityEntry[])) {
    setCitiesState((prev)=>{ const next=typeof update==='function'?(update as (p:CityEntry[])=>CityEntry[])(prev):update; storageSet('tzb-cities',next); return next })
  }
  function toggleUse24h() { const v=!use24h; setUse24h(v); storageSet('tzb-settings',{use24h:v}) }

  function addCity(city:{name:string;tz:string}) {
    if (cities.some((c)=>c.tz===city.tz&&c.name===city.name)) { show('Already added','info'); return }
    setCities([...cities,{id:Date.now().toString(36),name:city.name,tz:city.tz}]); show(`Added ${city.name}`,'success')
  }
  function removeCity(id:string) { setCities(cities.filter((c)=>c.id!==id)) }

  const filtered = ALL_CITIES.filter((c)=>!search||c.name.toLowerCase().includes(search.toLowerCase())||c.region.toLowerCase().includes(search.toLowerCase()))
  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const TABS = [{id:'clocks',label:'Clocks',icon:'🕐'},{id:'add',label:'Add City',icon:'🌍'},{id:'meeting',label:'Meeting',icon:'📅'}] as const

  return (
    <div style={{width:380,minHeight:480,background:'#fff',fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',display:'flex',flexDirection:'column'}}>
      {/* Header */}
      <div style={{padding:'16px 16px 0',borderBottom:'1px solid #E8ECF4'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:36,height:36,borderRadius:10,background:'#EBF3FF',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>🌍</div>
            <div>
              <div style={{fontSize:15,fontWeight:700,color:'#111827'}}>TimeZone Buddy</div>
              <div style={{fontSize:11,color:'#6B7280'}}>World Clocks & Meeting Planner</div>
            </div>
          </div>
          <button onClick={toggleUse24h}
            style={{height:28,padding:'0 10px',fontSize:11,fontWeight:600,border:`1.5px solid ${use24h?BLUE:'#E8ECF4'}`,borderRadius:7,background:use24h?'#EBF3FF':'#fff',color:use24h?BLUE:'#6B7280',cursor:'pointer'}}>
            {use24h?'24h':'12h'}
          </button>
        </div>
        <div style={{display:'flex'}}>
          {TABS.map((t)=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              style={{flex:1,height:36,fontSize:12,fontWeight:tab===t.id?600:400,color:tab===t.id?BLUE:'#6B7280',background:'none',border:'none',cursor:'pointer',borderBottom:tab===t.id?`2px solid ${BLUE}`:'2px solid transparent',display:'flex',alignItems:'center',justifyContent:'center',gap:4}}>
              <span>{t.icon}</span><span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab==='clocks' && (
        <div style={{flex:1,padding:12,display:'flex',flexDirection:'column',gap:8,overflowY:'auto'}}>
          {/* Local time card */}
          <div style={{background:'#EBF3FF',border:'1px solid #BFDBFE',borderRadius:12,padding:12}}>
            <div style={{fontSize:11,fontWeight:600,color:BLUE,marginBottom:2}}>Your local time</div>
            <div style={{fontSize:24,fontWeight:700,color:'#1E3A8A',fontVariantNumeric:'tabular-nums'}}>{fmtTime(localTz,use24h,tick)}</div>
            <div style={{fontSize:11,color:'#3B82F6',marginTop:2}}>{fmtDate(localTz,tick)} · {getOffset(localTz)}</div>
          </div>
          {cities.length===0 ? (
            <div style={{textAlign:'center',padding:'30px 0',color:'#9CA3AF'}}><div style={{fontSize:13,fontWeight:600,color:'#6B7280'}}>No cities added</div></div>
          ) : cities.map((city)=>(
            <div key={city.id} style={{display:'flex',alignItems:'center',gap:12,padding:'10px 12px',borderRadius:10,border:'1px solid #E8ECF4',background:'#F8FAFC'}}>
              <span style={{fontSize:20}}>{isDaytime(city.tz)?'☀️':'🌙'}</span>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:600,color:'#111827'}}>{city.name}</div>
                <div style={{fontSize:11,color:'#9CA3AF'}}>{fmtDate(city.tz,tick)} · {getOffset(city.tz)}</div>
              </div>
              <div style={{textAlign:'right'}}>
                <div style={{fontSize:16,fontWeight:700,color:'#111827',fontVariantNumeric:'tabular-nums'}}>{fmtTime(city.tz,use24h,tick)}</div>
              </div>
              <button onClick={()=>removeCity(city.id)} style={{background:'none',border:'none',cursor:'pointer',color:'#D1D5DB',fontSize:14,padding:'2px 4px'}}>✕</button>
            </div>
          ))}
        </div>
      )}

      {tab==='add' && (
        <div style={{flex:1,padding:12}}>
          <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search cities or regions…"
            style={{width:'100%',height:36,padding:'0 12px',fontSize:13,border:'1.5px solid #E8ECF4',borderRadius:8,background:'#F8FAFC',outline:'none',color:'#111827',boxSizing:'border-box',marginBottom:8}} />
          <div style={{overflowY:'auto',maxHeight:360,display:'flex',flexDirection:'column',gap:2}}>
            {filtered.map((city)=>{
              const added=cities.some((c)=>c.tz===city.tz&&c.name===city.name)
              return (
                <div key={`${city.name}-${city.tz}`} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 10px',borderRadius:8,background:'#F8FAFC'}}>
                  <div>
                    <div style={{fontSize:13,fontWeight:500,color:'#111827'}}>{city.name}</div>
                    <div style={{fontSize:11,color:'#9CA3AF'}}>{city.region} · {getOffset(city.tz)}</div>
                  </div>
                  <button onClick={()=>addCity(city)} disabled={added}
                    style={{height:28,padding:'0 12px',fontSize:12,fontWeight:600,border:'none',borderRadius:7,background:added?'#D1FAE5':BLUE,color:added?'#059669':'#fff',cursor:added?'default':'pointer'}}>
                    {added?'✓ Added':'+ Add'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab==='meeting' && (
        <div style={{padding:16,display:'flex',flexDirection:'column',gap:12}}>
          <div>
            <div style={{fontSize:12,fontWeight:500,color:'#374151',marginBottom:6}}>Meeting date & time</div>
            <input type="datetime-local" value={meetDate} onChange={(e)=>setMeetDate(e.target.value)}
              style={{width:'100%',height:38,padding:'0 12px',fontSize:13,border:'1.5px solid #E8ECF4',borderRadius:8,background:'#F8FAFC',outline:'none',color:'#111827',boxSizing:'border-box'}} />
          </div>
          <div>
            <div style={{fontSize:12,fontWeight:500,color:'#374151',marginBottom:6}}>Reference timezone</div>
            <select value={meetTz} onChange={(e)=>setMeetTz(e.target.value)}
              style={{width:'100%',height:38,padding:'0 12px',fontSize:13,border:'1.5px solid #E8ECF4',borderRadius:8,background:'#F8FAFC',outline:'none',color:'#111827',boxSizing:'border-box'}}>
              {[...new Set(ALL_CITIES.map((c)=>c.tz))].sort().map((tz)=><option key={tz} value={tz}>{tz}</option>)}
            </select>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:6}}>
            <div style={{fontSize:12,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:.5}}>Your cities</div>
            {cities.map((city)=>{
              const utcMs=new Date(meetDate).getTime()
              const refOff=new Date(new Date(meetDate).toLocaleString('en-US',{timeZone:meetTz})).getTime()-new Date(new Date(meetDate).toLocaleString('en-US')).getTime()
              const targetTime=new Date(utcMs-refOff)
              const h=getHour(city.tz,targetTime), isWork=h>=9&&h<18
              return (
                <div key={city.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 12px',borderRadius:10,border:`1px solid ${isWork?'#A7F3D0':'#E8ECF4'}`,background:isWork?'#F0FDF4':'#F8FAFC'}}>
                  <div>
                    <div style={{fontSize:13,fontWeight:600,color:'#111827'}}>{city.name}</div>
                    <div style={{fontSize:11,color:'#9CA3AF'}}>{getOffset(city.tz)}</div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontSize:14,fontWeight:700,color:'#111827'}}>{fmtTime(city.tz,use24h,targetTime)}</div>
                    <div style={{fontSize:11,fontWeight:600,color:isWork?'#059669':'#F59E0B'}}>{isWork?'✓ Work hours':'⚠ Off hours'}</div>
                  </div>
                </div>
              )
            })}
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
