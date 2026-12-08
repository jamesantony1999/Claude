import React, { useState, useEffect, useMemo } from 'react'
import { useToast } from '@bu/hooks'
import { copyToClipboard } from '@bu/utils'
import { storageGet, storageSet } from '@bu/storage'

const BLUE = '#2563EB'

interface HistoryEntry { id: string; text: string; wordCount: number; charCount: number; timestamp: number; label: string }
interface Stats { words: number; chars: number; charsNoSpaces: number; sentences: number; paragraphs: number; readingTime: number; speakingTime: number; avgWordLength: number; uniqueWords: number }

function computeStats(text: string): Stats {
  const words = text.trim() ? text.trim().split(/\s+/) : []
  return {
    words: words.length, chars: text.length, charsNoSpaces: text.replace(/\s/g,'').length,
    sentences: text.split(/[.!?]+/).filter((s) => s.trim()).length,
    paragraphs: text.split(/\n\s*\n/).filter((p) => p.trim()).length,
    readingTime: Math.ceil(words.length/238), speakingTime: Math.ceil(words.length/150),
    avgWordLength: words.length ? parseFloat((words.reduce((s,w)=>s+w.replace(/[^a-zA-Z]/g,'').length,0)/words.length).toFixed(1)) : 0,
    uniqueWords: new Set(words.map((w)=>w.toLowerCase().replace(/[^a-z]/g,''))).size,
  }
}
function computeKeywords(text: string) {
  const stop = new Set(['the','a','an','is','are','was','were','in','on','at','to','for','of','and','or','but','not','with','it','this','that','be','as','by','from','up','do','if'])
  const words = text.toLowerCase().split(/\s+/).map((w)=>w.replace(/[^a-z]/g,'')).filter((w)=>w.length>2&&!stop.has(w))
  const counts: Record<string,number> = {}; words.forEach((w)=>{counts[w]=(counts[w]??0)+1})
  return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([word,count])=>({word,count,density:parseFloat(((count/words.length)*100).toFixed(2))}))
}
const PLATFORMS = [
  {name:'Twitter / X',limit:280,icon:'𝕏'},{name:'LinkedIn Post',limit:3000,icon:'in'},
  {name:'Instagram Caption',limit:2200,icon:'📸'},{name:'Facebook Post',limit:63206,icon:'f'},
  {name:'Meta Ad',limit:125,icon:'📢'},{name:'Google Ad Headline',limit:30,icon:'G'},
  {name:'YouTube Title',limit:100,icon:'▶'},{name:'SMS',limit:160,icon:'💬'},{name:'Email Subject',limit:60,icon:'✉'},
]

export default function App() {
  const { show } = useToast()
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'analyze'|'keywords'|'social'|'history'>('analyze')
  const [history, setHistoryState] = useState<HistoryEntry[]>([])

  useEffect(() => { storageGet<HistoryEntry[]>('wcp-history').then((v)=>setHistoryState(v??[])) }, [])
  function setHistory(update: HistoryEntry[]|((p:HistoryEntry[])=>HistoryEntry[])) {
    setHistoryState((prev) => { const next = typeof update==='function'?(update as (p:HistoryEntry[])=>HistoryEntry[])(prev):update; storageSet('wcp-history',next); return next })
  }

  const stats = useMemo(()=>computeStats(text),[text])
  const keywords = useMemo(()=>computeKeywords(text),[text])
  const seoIssues: string[] = []
  if (stats.words<300) seoIssues.push('Under 300 words — too short for SEO')
  if (keywords.length>0&&keywords[0].density>5) seoIssues.push(`"${keywords[0].word}" used too often (${keywords[0].density}%)`)
  if (stats.words>0&&stats.sentences>0&&stats.words/stats.sentences>25) seoIssues.push('Average sentence too long (>25 words)')

  function saveHistory() {
    if (!text.trim()) return
    const entry: HistoryEntry = {id:Date.now().toString(36),text,wordCount:stats.words,charCount:stats.chars,timestamp:Date.now(),label:text.slice(0,40)+(text.length>40?'…':'')}
    setHistory([entry,...history].slice(0,20)); show('Saved!','success')
  }
  const filteredHistory = history.filter((h)=>!search||h.label.toLowerCase().includes(search.toLowerCase()))
  const TABS = [{id:'analyze',label:'Analyze',icon:'📊'},{id:'keywords',label:'Keywords',icon:'🔑'},{id:'social',label:'Social',icon:'📱'},{id:'history',label:'History',icon:'🕐'}] as const

  return (
    <div style={{width:420,minHeight:480,background:'#fff',fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',display:'flex',flexDirection:'column'}}>
      {/* Header */}
      <div style={{padding:'16px 16px 0',borderBottom:'1px solid #E8ECF4'}}>
        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:14}}>
          <div style={{width:36,height:36,borderRadius:10,background:'#EBF3FF',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>📝</div>
          <div>
            <div style={{fontSize:15,fontWeight:700,color:'#111827'}}>WordCounter Pro</div>
            <div style={{fontSize:11,color:'#6B7280'}}>Text Analysis & SEO</div>
          </div>
          {text && <div style={{marginLeft:'auto',background:'#EBF3FF',borderRadius:8,padding:'4px 10px',fontSize:13,fontWeight:700,color:BLUE}}>{stats.words.toLocaleString()} words</div>}
        </div>
        <div style={{display:'flex'}}>
          {TABS.map((t)=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{flex:1,height:36,fontSize:12,fontWeight:tab===t.id?600:400,color:tab===t.id?BLUE:'#6B7280',background:'none',border:'none',cursor:'pointer',borderBottom:tab===t.id?`2px solid ${BLUE}`:'2px solid transparent',display:'flex',alignItems:'center',justifyContent:'center',gap:4}}>
              <span>{t.icon}</span><span style={{display:'none'}}>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab==='analyze' && (
        <div style={{flex:1,padding:16,display:'flex',flexDirection:'column',gap:12}}>
          <textarea value={text} onChange={(e)=>setText(e.target.value)} placeholder="Paste or type your text here…"
            style={{width:'100%',height:100,padding:12,fontSize:13,border:'1.5px solid #E8ECF4',borderRadius:10,resize:'none',outline:'none',color:'#111827',background:'#F8FAFC',boxSizing:'border-box',fontFamily:'inherit'}} />
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8}}>
            {[['Words',stats.words.toLocaleString()],['Characters',stats.chars.toLocaleString()],['No Spaces',stats.charsNoSpaces.toLocaleString()],['Sentences',stats.sentences],['Paragraphs',stats.paragraphs],['Unique Words',stats.uniqueWords],['Reading Time',`${stats.readingTime} min`],['Speaking Time',`${stats.speakingTime} min`],['Avg Word Len',`${stats.avgWordLength} ch`]].map(([label,value])=>(
              <div key={String(label)} style={{background:'#F8FAFC',border:'1px solid #E8ECF4',borderRadius:10,padding:10,textAlign:'center'}}>
                <div style={{fontSize:16,fontWeight:700,color:'#111827'}}>{value}</div>
                <div style={{fontSize:10,color:'#6B7280',marginTop:2}}>{label}</div>
              </div>
            ))}
          </div>
          {seoIssues.length>0 && (
            <div style={{background:'#FFFBEB',border:'1px solid #FDE68A',borderRadius:10,padding:10}}>
              <div style={{fontSize:12,fontWeight:600,color:'#D97706',marginBottom:4}}>⚠ SEO Suggestions</div>
              {seoIssues.map((issue,i)=><div key={i} style={{fontSize:11,color:'#92400E'}}>• {issue}</div>)}
            </div>
          )}
          <div style={{display:'flex',gap:8}}>
            <button onClick={()=>copyToClipboard(`Words: ${stats.words} | Chars: ${stats.chars} | Reading: ${stats.readingTime} min`).then(()=>show('Copied!','success'))}
              style={{flex:1,height:38,fontSize:12,fontWeight:500,border:`1.5px solid ${BLUE}`,borderRadius:8,background:'#fff',color:BLUE,cursor:'pointer'}}>Copy Stats</button>
            <button onClick={saveHistory}
              style={{flex:1,height:38,fontSize:12,fontWeight:600,border:'none',borderRadius:8,background:BLUE,color:'#fff',cursor:'pointer'}}>Save to History</button>
          </div>
        </div>
      )}

      {tab==='keywords' && (
        <div style={{flex:1,padding:16}}>
          {keywords.length===0 ? (
            <div style={{textAlign:'center',padding:'40px 0',color:'#9CA3AF'}}><div style={{fontSize:13,fontWeight:600,color:'#6B7280'}}>Enter text in Analyze tab first</div></div>
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <div style={{fontSize:12,color:'#6B7280',marginBottom:4}}>Top {keywords.length} keywords (stop words excluded)</div>
              {keywords.map((kw)=>(
                <div key={kw.word} style={{display:'flex',alignItems:'center',gap:8}}>
                  <span style={{fontSize:12,fontWeight:500,color:'#111827',width:90,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{kw.word}</span>
                  <div style={{flex:1,height:8,background:'#F0F7FF',borderRadius:4,overflow:'hidden'}}>
                    <div style={{height:'100%',background:BLUE,borderRadius:4,width:`${Math.min((kw.count/keywords[0].count)*100,100)}%`}} />
                  </div>
                  <span style={{fontSize:11,color:'#6B7280',width:24,textAlign:'right'}}>{kw.count}×</span>
                  <span style={{fontSize:11,color:BLUE,width:36,textAlign:'right'}}>{kw.density}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab==='social' && (
        <div style={{flex:1,padding:16,display:'flex',flexDirection:'column',gap:6}}>
          <div style={{fontSize:12,color:'#6B7280',marginBottom:4}}>Character count: {stats.chars}</div>
          {PLATFORMS.map((p)=>{
            const over=stats.chars>p.limit, pct=Math.min((stats.chars/p.limit)*100,100)
            return (
              <div key={p.name} style={{padding:'8px 10px',borderRadius:8,border:`1px solid ${over?'#FECACA':'#E8ECF4'}`,background:over?'#FFF5F5':'#F8FAFC'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                  <div style={{display:'flex',alignItems:'center',gap:6}}>
                    <span style={{fontSize:11,fontFamily:'monospace',background:'#EBF3FF',color:BLUE,borderRadius:4,padding:'1px 4px'}}>{p.icon}</span>
                    <span style={{fontSize:12,fontWeight:500,color:'#111827'}}>{p.name}</span>
                  </div>
                  <span style={{fontSize:12,fontWeight:600,color:over?'#EF4444':'#6B7280'}}>{stats.chars}/{p.limit}{over?` (+${stats.chars-p.limit})`:''}</span>
                </div>
                <div style={{height:4,background:'#E8ECF4',borderRadius:2,overflow:'hidden'}}>
                  <div style={{height:'100%',background:over?'#EF4444':BLUE,width:`${pct}%`,transition:'width .3s',borderRadius:2}} />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab==='history' && (
        <div style={{flex:1,padding:12}}>
          <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search history…"
            style={{width:'100%',height:36,padding:'0 12px',fontSize:13,border:'1.5px solid #E8ECF4',borderRadius:8,background:'#F8FAFC',outline:'none',color:'#111827',boxSizing:'border-box',marginBottom:10}} />
          {filteredHistory.length===0 ? (
            <div style={{textAlign:'center',padding:'30px 0',color:'#9CA3AF'}}><div style={{fontSize:13,fontWeight:600,color:'#6B7280'}}>No history yet</div></div>
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:6}}>
              {filteredHistory.map((h)=>(
                <div key={h.id} onClick={()=>{setText(h.text);setTab('analyze')}}
                  style={{padding:'10px 12px',borderRadius:8,background:'#F8FAFC',border:'1px solid #E8ECF4',cursor:'pointer'}}>
                  <div style={{fontSize:12,fontWeight:600,color:'#111827',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{h.label}</div>
                  <div style={{fontSize:11,color:'#9CA3AF',marginTop:2}}>{h.wordCount} words · {new Date(h.timestamp).toLocaleDateString()}</div>
                </div>
              ))}
              <button onClick={()=>{setHistory([]);show('Cleared','info')}} style={{height:32,fontSize:12,color:'#EF4444',background:'none',border:'1px solid #FEE2E2',borderRadius:8,cursor:'pointer',marginTop:4}}>Clear History</button>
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
