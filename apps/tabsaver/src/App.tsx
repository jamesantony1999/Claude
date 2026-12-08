import React, { useState, useEffect } from 'react'
import { useToast } from '@bu/hooks'
import { storageGet, storageSet } from '@bu/storage'

const BLUE = '#2563EB'

interface TabInfo { url: string; title: string; favIconUrl?: string }
interface Session { id: string; name: string; tabs: TabInfo[]; savedAt: number }

export default function App() {
  const { show } = useToast()
  const [sessions, setSessionsState] = useState<Session[]>([])
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'sessions'|'save'>('sessions')
  const [sessionName, setSessionName] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedId, setExpandedId] = useState<string|null>(null)
  const [deleteId, setDeleteId] = useState<string|null>(null)

  useEffect(()=>{ storageGet<Session[]>('tabsaver-sessions').then((v)=>setSessionsState(v??[])) },[])
  function setSessions(update: Session[]|((p:Session[])=>Session[])) {
    setSessionsState((prev)=>{ const next=typeof update==='function'?(update as (p:Session[])=>Session[])(prev):update; storageSet('tabsaver-sessions',next); return next })
  }

  async function saveCurrentTabs() {
    if (!sessionName.trim()) { show('Enter a session name','error'); return }
    setLoading(true)
    try {
      const tabs = await chrome.tabs.query({currentWindow:true})
      const tabInfos: TabInfo[] = tabs.filter((t)=>t.url).map((t)=>({url:t.url!,title:t.title||t.url!,favIconUrl:t.favIconUrl}))
      if (!tabInfos.length) { show('No tabs to save','error'); return }
      const session: Session = {id:Date.now().toString(36),name:sessionName.trim(),tabs:tabInfos,savedAt:Date.now()}
      setSessions([session,...sessions]); setSessionName(''); setTab('sessions')
      show(`Saved ${tabInfos.length} tabs`,'success')
    } catch { show('Could not read tabs','error') } finally { setLoading(false) }
  }
  async function restoreSession(session: Session) {
    try { for (const t of session.tabs) await chrome.tabs.create({url:t.url}); show(`Opened ${session.tabs.length} tabs`,'success') }
    catch { show('Could not restore session','error') }
  }
  function deleteSession(id: string) { setSessions(sessions.filter((s)=>s.id!==id)); setDeleteId(null); show('Deleted','info') }
  function exportSession(session: Session) {
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(session,null,2)],{type:'application/json'}))
    a.download=`${session.name.replace(/\s+/g,'-')}.json`; a.click()
  }
  async function importSession() {
    const input=document.createElement('input'); input.type='file'; input.accept='.json'
    input.onchange=async()=>{
      const file=input.files?.[0]; if (!file) return
      try { const data=JSON.parse(await file.text()) as Session; if (!data.name||!Array.isArray(data.tabs)) throw new Error(); setSessions([{...data,id:Date.now().toString(36),savedAt:Date.now()},...sessions]); show(`Imported "${data.name}"`,'success') }
      catch { show('Invalid session file','error') }
    }; input.click()
  }

  const filtered = sessions.filter((s)=>!search||s.name.toLowerCase().includes(search.toLowerCase()))
  const TABS = [{id:'sessions',label:'Sessions'},{id:'save',label:'Save Current'}] as const

  return (
    <div style={{width:380,minHeight:460,background:'#fff',fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',display:'flex',flexDirection:'column'}}>
      {/* Header */}
      <div style={{padding:'16px 16px 0',borderBottom:'1px solid #E8ECF4'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:36,height:36,borderRadius:10,background:'#EBF3FF',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>📑</div>
            <div>
              <div style={{fontSize:15,fontWeight:700,color:'#111827'}}>TabSaver</div>
              <div style={{fontSize:11,color:'#6B7280'}}>Save & Restore Tab Sessions</div>
            </div>
          </div>
          <div style={{display:'flex',gap:6}}>
            <button onClick={importSession} style={{height:28,padding:'0 10px',fontSize:11,fontWeight:500,border:'1.5px solid #E8ECF4',borderRadius:7,background:'#fff',color:'#6B7280',cursor:'pointer'}}>↑ Import</button>
            <div style={{background:'#EBF3FF',borderRadius:8,padding:'4px 10px',fontSize:13,fontWeight:700,color:BLUE}}>{sessions.length}</div>
          </div>
        </div>
        <div style={{display:'flex'}}>
          {TABS.map((t)=>(
            <button key={t.id} onClick={()=>setTab(t.id)}
              style={{flex:1,height:36,fontSize:12,fontWeight:tab===t.id?600:400,color:tab===t.id?BLUE:'#6B7280',background:'none',border:'none',cursor:'pointer',borderBottom:tab===t.id?`2px solid ${BLUE}`:'2px solid transparent'}}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab==='sessions' ? (
        <div style={{flex:1,overflowY:'auto',padding:12,display:'flex',flexDirection:'column',gap:8}}>
          <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search sessions…"
            style={{width:'100%',height:36,padding:'0 12px',fontSize:13,border:'1.5px solid #E8ECF4',borderRadius:8,background:'#F8FAFC',outline:'none',color:'#111827',boxSizing:'border-box'}} />
          {filtered.length===0 ? (
            <div style={{textAlign:'center',padding:'40px 0',color:'#9CA3AF'}}>
              <div style={{fontSize:32,marginBottom:8}}>📑</div>
              <div style={{fontSize:13,fontWeight:600,color:'#6B7280'}}>{search?'No matches':'No sessions saved'}</div>
              <div style={{fontSize:11,marginTop:4}}>{search?'Try different search.':'Switch to "Save Current" to save your tabs.'}</div>
            </div>
          ) : filtered.map((session)=>(
            <div key={session.id} style={{borderRadius:10,border:'1px solid #E8ECF4',overflow:'hidden',background:'#F8FAFC'}}>
              <div style={{padding:'10px 12px'}}>
                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:8,marginBottom:8}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,color:'#111827',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{session.name}</div>
                    <div style={{fontSize:11,color:'#9CA3AF',marginTop:2}}>{session.tabs.length} tabs · {new Date(session.savedAt).toLocaleString()}</div>
                  </div>
                  <div style={{display:'flex',gap:4}}>
                    <button onClick={()=>setExpandedId(expandedId===session.id?null:session.id)} style={{height:26,width:26,display:'flex',alignItems:'center',justifyContent:'center',border:'1px solid #E8ECF4',borderRadius:6,background:'#fff',cursor:'pointer',fontSize:11,color:'#6B7280'}}>{expandedId===session.id?'▲':'▼'}</button>
                    <button onClick={()=>exportSession(session)} style={{height:26,width:26,display:'flex',alignItems:'center',justifyContent:'center',border:'1px solid #E8ECF4',borderRadius:6,background:'#fff',cursor:'pointer',fontSize:11,color:'#6B7280'}}>↓</button>
                    <button onClick={()=>setDeleteId(session.id)} style={{height:26,width:26,display:'flex',alignItems:'center',justifyContent:'center',border:'none',borderRadius:6,background:'#FFF5F5',cursor:'pointer',fontSize:11,color:'#EF4444'}}>✕</button>
                  </div>
                </div>
                <button onClick={()=>restoreSession(session)}
                  style={{width:'100%',height:36,fontSize:13,fontWeight:600,background:BLUE,color:'#fff',border:'none',borderRadius:8,cursor:'pointer'}}>
                  Open All Tabs
                </button>
              </div>
              {expandedId===session.id && (
                <div style={{borderTop:'1px solid #E8ECF4',padding:'8px 12px',maxHeight:140,overflowY:'auto',display:'flex',flexDirection:'column',gap:4}}>
                  {session.tabs.map((t,i)=>(
                    <div key={i} style={{display:'flex',alignItems:'center',gap:6}}>
                      {t.favIconUrl?<img src={t.favIconUrl} alt="" style={{width:14,height:14,borderRadius:2,flexShrink:0}}/>:<span style={{fontSize:12,flexShrink:0}}>🔗</span>}
                      <span style={{fontSize:11,color:'#6B7280',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{flex:1,padding:16,display:'flex',flexDirection:'column',gap:14}}>
          <div>
            <div style={{fontSize:12,fontWeight:500,color:'#374151',marginBottom:6}}>Session name</div>
            <input type="text" value={sessionName} onChange={(e)=>setSessionName(e.target.value)} onKeyDown={(e)=>{ if (e.key==='Enter') saveCurrentTabs() }}
              placeholder='e.g. "Morning research", "Project X"'
              style={{width:'100%',height:40,padding:'0 12px',fontSize:13,border:'1.5px solid #E8ECF4',borderRadius:9,background:'#F8FAFC',outline:'none',color:'#111827',boxSizing:'border-box'}} />
          </div>
          <div style={{background:'#F0F7FF',border:'1px solid #BFDBFE',borderRadius:10,padding:12,fontSize:12,color:'#1E40AF',lineHeight:1.6}}>
            All currently open tabs in this window will be saved to this session. You can restore them anytime from the Sessions tab.
          </div>
          <button onClick={saveCurrentTabs} disabled={loading||!sessionName.trim()}
            style={{width:'100%',height:44,fontSize:14,fontWeight:600,background:sessionName.trim()?BLUE:'#D1D5DB',color:'#fff',border:'none',borderRadius:10,cursor:sessionName.trim()?'pointer':'not-allowed'}}>
            {loading?'Saving…':'💾 Save All Tabs as Session'}
          </button>
        </div>
      )}

      {/* Confirm delete */}
      {deleteId && (
        <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,.4)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:50}}>
          <div style={{background:'#fff',borderRadius:14,padding:20,margin:16,maxWidth:280,width:'100%',boxShadow:'0 20px 40px rgba(0,0,0,.15)'}}>
            <div style={{fontSize:15,fontWeight:700,color:'#111827',marginBottom:6}}>Delete Session?</div>
            <div style={{fontSize:13,color:'#6B7280',marginBottom:16}}>"{sessions.find((s)=>s.id===deleteId)?.name}" will be permanently deleted.</div>
            <div style={{display:'flex',gap:8}}>
              <button onClick={()=>setDeleteId(null)} style={{flex:1,height:36,fontSize:13,border:'1px solid #E8ECF4',borderRadius:8,background:'#fff',cursor:'pointer',color:'#374151'}}>Cancel</button>
              <button onClick={()=>deleteSession(deleteId)} style={{flex:1,height:36,fontSize:13,fontWeight:600,border:'none',borderRadius:8,background:'#EF4444',color:'#fff',cursor:'pointer'}}>Delete</button>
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
