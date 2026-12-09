import React, { useState, useEffect } from 'react'
import { useToast } from '@bu/hooks'

const BLUE = '#2563EB'

interface MetaData {
  url: string; title: string; description: string; keywords: string; canonical: string; robots: string; author: string; lang: string; charset: string; viewport: string
  og: { title: string; description: string; image: string; url: string; type: string; siteName: string }
  twitter: { card: string; title: string; description: string; image: string; site: string }
  images: { src: string; alt: string; naturalWidth: number; naturalHeight: number }[]
  headings: { level: number; text: string }[]
  schemaTypes: string[]; wordCount: number; issues: string[]; score: number
}

function inspect(): MetaData {
  const getMeta = (name: string) => document.querySelector(`meta[name="${name}"]`)?.getAttribute('content')||document.querySelector(`meta[property="${name}"]`)?.getAttribute('content')||''
  const og={title:getMeta('og:title'),description:getMeta('og:description'),image:getMeta('og:image'),url:getMeta('og:url'),type:getMeta('og:type'),siteName:getMeta('og:site_name')}
  const twitter={card:getMeta('twitter:card'),title:getMeta('twitter:title'),description:getMeta('twitter:description'),image:getMeta('twitter:image'),site:getMeta('twitter:site')}
  const images=Array.from(document.images).slice(0,20).map((img)=>({src:img.src,alt:img.alt,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight}))
  const headings=Array.from(document.querySelectorAll('h1,h2,h3')).map((h)=>({level:parseInt(h.tagName[1],10),text:h.textContent?.trim().slice(0,80)||''}))
  const schemaTypes=Array.from(document.querySelectorAll('[type="application/ld+json"]')).flatMap((s)=>{try{const d=JSON.parse(s.textContent||'{}');return[d['@type']].filter(Boolean)}catch{return[]}})
  const wordCount=document.body.innerText.split(/\s+/).filter(Boolean).length
  const title=document.title, desc=getMeta('description')
  const issues: string[]=[]
  if (!title) issues.push('Missing page title')
  else if (title.length<30) issues.push(`Title too short (${title.length} chars; aim 50-60)`)
  else if (title.length>60) issues.push(`Title too long (${title.length} chars; aim 50-60)`)
  if (!desc) issues.push('Missing meta description')
  else if (desc.length<120) issues.push(`Description too short (${desc.length} chars; aim 150-160)`)
  else if (desc.length>160) issues.push(`Description too long (${desc.length} chars; aim 150-160)`)
  if (!og.image) issues.push('Missing og:image (social share image)')
  if (!og.title) issues.push('Missing og:title')
  if (images.some((i)=>!i.alt)) issues.push(`${images.filter((i)=>!i.alt).length} images missing alt text`)
  if (headings.filter((h)=>h.level===1).length!==1) issues.push('Page should have exactly one H1')
  return {url:location.href,title,description:desc,keywords:getMeta('keywords'),canonical:document.querySelector('link[rel="canonical"]')?.getAttribute('href')||'',robots:getMeta('robots'),author:getMeta('author'),lang:document.documentElement.lang||'',charset:document.characterSet||'',viewport:getMeta('viewport'),og,twitter,images,headings,schemaTypes,wordCount,issues,score:Math.max(0,100-issues.length*12)}
}

function Row({label,value}:{label:string;value?:string|null}) {
  const { show } = useToast()
  return (
    <div style={{display:'flex',alignItems:'flex-start',gap:8,padding:'8px 0',borderBottom:'1px solid #F3F4F6'}}>
      <span style={{fontSize:11,color:'#9CA3AF',width:100,flexShrink:0,paddingTop:1}}>{label}</span>
      {value ? (
        <div style={{display:'flex',flex:1,gap:4,alignItems:'flex-start'}}>
          <span style={{fontSize:12,color:'#111827',flex:1,wordBreak:'break-all',lineHeight:1.5}}>{value}</span>
          <button onClick={()=>navigator.clipboard.writeText(value).then(()=>show('Copied!','success'))}
            style={{background:'none',border:'none',cursor:'pointer',color:'#D1D5DB',fontSize:12,padding:'0 2px',flexShrink:0}}>⎘</button>
        </div>
      ) : (
        <span style={{fontSize:12,color:'#D1D5DB',fontStyle:'italic'}}>Not set</span>
      )}
    </div>
  )
}

export default function App() {
  const { show } = useToast()
  const [data, setData] = useState<MetaData|null>(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'overview'|'social'|'structure'|'issues'>('overview')

  async function runInspect() {
    setLoading(true)
    try {
      const [currentTab] = await chrome.tabs.query({active:true,currentWindow:true})
      if (!currentTab?.id) { show('No active tab','error'); setLoading(false); return }
      const [{result}] = await chrome.scripting.executeScript({target:{tabId:currentTab.id},func:inspect})
      setData(result as MetaData)
    } catch { show('Could not inspect this page','error') } finally { setLoading(false) }
  }
  useEffect(()=>{ if (typeof chrome!=='undefined'&&chrome.tabs) runInspect() },[])

  const scoreColor = data ? data.score>=80?'#059669':data.score>=60?'#D97706':'#EF4444' : '#9CA3AF'
  const TABS=[{id:'overview',label:'Overview',icon:'📋'},{id:'social',label:'Social',icon:'📣'},{id:'structure',label:'Structure',icon:'🏗'},{id:'issues',label:'Issues',icon:'⚠',badge:data?.issues.length}] as const

  return (
    <div style={{width:400,minHeight:460,background:'#fff',fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',display:'flex',flexDirection:'column'}}>
      {/* Header */}
      <div style={{padding:'16px 16px 0',borderBottom:'1px solid #E8ECF4'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:36,height:36,borderRadius:10,background:'#EBF3FF',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>🔍</div>
            <div>
              <div style={{fontSize:15,fontWeight:700,color:'#111827'}}>SEO & Meta Inspector</div>
              <div style={{fontSize:11,color:'#6B7280'}}>Analyze any page's SEO metadata</div>
            </div>
          </div>
          {data && (
            <div style={{textAlign:'right'}}>
              <div style={{fontSize:18,fontWeight:700,color:scoreColor}}>{data.score}/100</div>
              <div style={{fontSize:10,color:'#9CA3AF'}}>SEO Score</div>
            </div>
          )}
        </div>
        {data && (
          <div style={{height:4,background:'#F3F4F6',borderRadius:2,marginBottom:12,overflow:'hidden'}}>
            <div style={{height:'100%',background:scoreColor,width:`${data.score}%`,borderRadius:2,transition:'width .7s'}} />
          </div>
        )}
        <div style={{display:'flex',gap:0}}>
          {TABS.map((t)=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{flex:1,height:36,fontSize:11,fontWeight:tab===t.id?600:400,color:tab===t.id?BLUE:'#6B7280',background:'none',border:'none',cursor:'pointer',borderBottom:tab===t.id?`2px solid ${BLUE}`:'2px solid transparent',position:'relative',display:'flex',alignItems:'center',justifyContent:'center',gap:3}}>
              {t.icon} {t.label}
              {'badge' in t && t.badge ? <span style={{position:'absolute',top:4,right:8,background:'#EF4444',color:'#fff',fontSize:9,fontWeight:700,borderRadius:'50%',width:14,height:14,display:'flex',alignItems:'center',justifyContent:'center'}}>{t.badge}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:'#9CA3AF',flexDirection:'column',gap:8}}>
          <div style={{fontSize:24}}>🔍</div><div style={{fontSize:13}}>Inspecting page…</div>
        </div>
      ) : !data ? (
        <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center'}}>
          <button onClick={runInspect} style={{height:40,padding:'0 24px',fontSize:13,fontWeight:600,background:BLUE,color:'#fff',border:'none',borderRadius:10,cursor:'pointer'}}>Inspect Page</button>
        </div>
      ) : (
        <div style={{flex:1,overflowY:'auto',padding:14}}>
          {tab==='overview' && (
            <div>
              <Row label="Title" value={data.title} />
              <Row label="Description" value={data.description} />
              <Row label="Keywords" value={data.keywords} />
              <Row label="Canonical" value={data.canonical} />
              <Row label="Robots" value={data.robots} />
              <Row label="Author" value={data.author} />
              <Row label="Language" value={data.lang} />
              <Row label="Charset" value={data.charset} />
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginTop:12}}>
                {[['Words',data.wordCount.toLocaleString()],['Images',data.images.length],['Headings',data.headings.length]].map(([l,v])=>(
                  <div key={String(l)} style={{background:'#F8FAFC',border:'1px solid #E8ECF4',borderRadius:8,padding:'8px 10px',textAlign:'center'}}>
                    <div style={{fontSize:16,fontWeight:700,color:'#111827'}}>{v}</div>
                    <div style={{fontSize:10,color:'#6B7280'}}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {tab==='social' && (
            <div>
              <div style={{fontSize:12,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:.5,marginBottom:8}}>Open Graph</div>
              <Row label="og:title" value={data.og.title} />
              <Row label="og:description" value={data.og.description} />
              <Row label="og:image" value={data.og.image} />
              <Row label="og:url" value={data.og.url} />
              <Row label="og:type" value={data.og.type} />
              {data.og.image && <img src={data.og.image} alt="OG" style={{width:'100%',maxHeight:120,objectFit:'cover',borderRadius:8,border:'1px solid #E8ECF4',marginTop:8,marginBottom:12}} />}
              <div style={{fontSize:12,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:.5,marginBottom:8}}>Twitter Card</div>
              <Row label="twitter:card" value={data.twitter.card} />
              <Row label="twitter:title" value={data.twitter.title} />
              <Row label="twitter:description" value={data.twitter.description} />
              <Row label="twitter:site" value={data.twitter.site} />
            </div>
          )}
          {tab==='structure' && (
            <div>
              {data.headings.length>0 && (
                <div style={{marginBottom:16}}>
                  <div style={{fontSize:12,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:.5,marginBottom:8}}>Headings ({data.headings.length})</div>
                  <div style={{display:'flex',flexDirection:'column',gap:4}}>
                    {data.headings.map((h,i)=>(
                      <div key={i} style={{display:'flex',alignItems:'center',gap:6,paddingLeft:(h.level-1)*12}}>
                        <span style={{fontSize:10,fontWeight:700,background:h.level===1?BLUE:h.level===2?'#6B7280':'#D1D5DB',color:'#fff',borderRadius:4,padding:'1px 5px'}}>H{h.level}</span>
                        <span style={{fontSize:12,color:'#374151'}}>{h.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {data.schemaTypes.length>0 && (
                <div style={{marginBottom:16}}>
                  <div style={{fontSize:12,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:.5,marginBottom:8}}>Schema Types</div>
                  <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                    {data.schemaTypes.map((t,i)=><span key={i} style={{fontSize:11,background:'#EBF3FF',color:BLUE,borderRadius:5,padding:'2px 7px',fontWeight:500}}>{t}</span>)}
                  </div>
                </div>
              )}
              <div style={{fontSize:12,fontWeight:600,color:'#6B7280',textTransform:'uppercase',letterSpacing:.5,marginBottom:8}}>Images ({data.images.length})</div>
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                {data.images.slice(0,8).map((img,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:8,borderRadius:8,background:'#F8FAFC',border:'1px solid #E8ECF4'}}>
                    {img.src&&<img src={img.src} alt="" style={{width:40,height:30,objectFit:'cover',borderRadius:4,flexShrink:0}} />}
                    <div style={{minWidth:0}}>
                      <div style={{fontSize:11,color:img.alt?'#111827':'#EF4444',fontStyle:img.alt?'normal':'italic'}}>{img.alt||'No alt text'}</div>
                      <div style={{fontSize:10,color:'#9CA3AF'}}>{img.naturalWidth}×{img.naturalHeight}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {tab==='issues' && (
            <div>
              {data.issues.length===0 ? (
                <div style={{textAlign:'center',padding:'30px 0'}}>
                  <div style={{fontSize:36,marginBottom:8}}>✅</div>
                  <div style={{fontSize:14,fontWeight:600,color:'#059669'}}>No issues found!</div>
                  <div style={{fontSize:12,color:'#9CA3AF',marginTop:4}}>Score: {data.score}/100</div>
                </div>
              ) : (
                <div style={{display:'flex',flexDirection:'column',gap:8}}>
                  <div style={{fontSize:12,color:'#6B7280'}}>{data.issues.length} issue{data.issues.length!==1?'s':''} found</div>
                  {data.issues.map((issue,i)=>(
                    <div key={i} style={{display:'flex',gap:8,padding:10,borderRadius:8,background:'#FFFBEB',border:'1px solid #FDE68A'}}>
                      <span style={{color:'#D97706',flexShrink:0}}>⚠</span>
                      <span style={{fontSize:12,color:'#92400E',lineHeight:1.5}}>{issue}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {data && (
        <div style={{padding:'10px 14px',borderTop:'1px solid #E8ECF4'}}>
          <button onClick={runInspect} disabled={loading}
            style={{width:'100%',height:38,fontSize:13,fontWeight:600,background:BLUE,color:'#fff',border:'none',borderRadius:9,cursor:loading?'not-allowed':'pointer',opacity:loading?.6:1}}>
            {loading?'Inspecting…':'↻ Re-inspect Page'}
          </button>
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
