import React, { useState } from 'react'
import { useToast } from '@bu/hooks'

const BLUE = '#2563EB'

interface ImageInfo { src: string; alt: string; hasAlt: boolean; naturalWidth: number; naturalHeight: number; displayWidth: number; displayHeight: number; loading: string; format: string; srcset: string; order: number; issues: string[] }
interface InspectResult { images: ImageInfo[]; timestamp: number }

function inspect(): InspectResult {
  const imgs = Array.from(document.images)
  const images: ImageInfo[] = imgs.map((img,i)=>{
    const issues: string[]=[]
    if (!img.alt) issues.push('Missing alt text')
    if (img.naturalWidth>0&&img.width>0&&img.naturalWidth<img.width*0.8) issues.push('Scaled up — may be blurry')
    if (img.naturalWidth>img.width*3) issues.push('Over-served — larger than needed')
    return {src:img.src,alt:img.alt,hasAlt:img.hasAttribute('alt')&&img.alt!=='',naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,displayWidth:img.width,displayHeight:img.height,loading:img.loading||'eager',format:img.src.split('.').pop()?.split('?')[0]?.toUpperCase().slice(0,4)||'?',srcset:img.srcset,order:i,issues}
  })
  return {images,timestamp:Date.now()}
}

export default function App() {
  const { show } = useToast()
  const [result, setResult] = useState<InspectResult|null>(null)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<'order'|'size'|'name'>('order')
  const [showMissingAlt, setShowMissingAlt] = useState(false)
  const [selected, setSelected] = useState<ImageInfo|null>(null)

  async function runInspect() {
    setLoading(true); setSelected(null)
    try {
      const [currentTab] = await chrome.tabs.query({active:true,currentWindow:true})
      if (!currentTab?.id) { show('No active tab','error'); setLoading(false); return }
      const [{result:data}] = await chrome.scripting.executeScript({target:{tabId:currentTab.id},func:inspect})
      setResult(data as InspectResult)
    } catch { show('Could not inspect page','error') } finally { setLoading(false) }
  }

  const images = result?.images ?? []
  const missingAlt = images.filter((i)=>!i.hasAlt).length
  const lazyLoaded = images.filter((i)=>i.loading==='lazy').length
  const totalIssues = images.reduce((s,i)=>s+i.issues.length,0)

  let filtered = images.filter((img)=>{
    if (showMissingAlt&&img.hasAlt) return false
    if (search) { const q=search.toLowerCase(); return img.src.toLowerCase().includes(q)||img.alt.toLowerCase().includes(q)||img.format.toLowerCase().includes(q) }
    return true
  })
  if (sortBy==='size') filtered=[...filtered].sort((a,b)=>b.naturalWidth*b.naturalHeight-a.naturalWidth*a.naturalHeight)
  else if (sortBy==='name') filtered=[...filtered].sort((a,b)=>a.src.localeCompare(b.src))

  return (
    <div style={{width:420,minHeight:460,background:'#fff',fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',display:'flex',flexDirection:'column'}}>
      {/* Header */}
      <div style={{padding:'16px 16px 0',borderBottom:'1px solid #E8ECF4'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:14}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:36,height:36,borderRadius:10,background:'#FEF3C7',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>🖼</div>
            <div>
              <div style={{fontSize:15,fontWeight:700,color:'#111827'}}>ImageInspect</div>
              <div style={{fontSize:11,color:'#6B7280'}}>Image Audit & Analysis</div>
            </div>
          </div>
          <button onClick={runInspect} disabled={loading}
            style={{height:32,padding:'0 14px',fontSize:12,fontWeight:600,background:BLUE,color:'#fff',border:'none',borderRadius:8,cursor:loading?'not-allowed':'pointer',opacity:loading?.6:1}}>
            {loading?'…':result?'↻ Re-scan':'▶ Scan Page'}
          </button>
        </div>

        {/* Summary stats */}
        {result && (
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:6,marginBottom:12}}>
            {[['Total',images.length,'#111827'],['No Alt',missingAlt,missingAlt>0?'#EF4444':'#059669'],['Lazy',lazyLoaded,'#D97706'],['Issues',totalIssues,totalIssues>0?'#EF4444':'#059669']].map(([l,v,c])=>(
              <div key={String(l)} style={{background:'#F8FAFC',border:'1px solid #E8ECF4',borderRadius:8,padding:'6px 8px',textAlign:'center'}}>
                <div style={{fontSize:16,fontWeight:700,color:String(c)}}>{v}</div>
                <div style={{fontSize:10,color:'#6B7280'}}>{l}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!result&&!loading ? (
        <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,padding:24}}>
          <div style={{fontSize:48,opacity:.2}}>🖼</div>
          <div style={{fontSize:13,color:'#9CA3AF',textAlign:'center'}}>Click "Scan Page" to inspect all images on the current page</div>
        </div>
      ) : loading ? (
        <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:8,color:'#9CA3AF'}}>
          <div style={{fontSize:24}}>🔍</div><div style={{fontSize:13}}>Scanning images…</div>
        </div>
      ) : selected ? (
        <div style={{flex:1,overflowY:'auto',padding:14}}>
          <button onClick={()=>setSelected(null)} style={{background:'none',border:'none',cursor:'pointer',color:BLUE,fontSize:12,fontWeight:500,marginBottom:10,display:'flex',alignItems:'center',gap:4}}>
            ← Back to list
          </button>
          {selected.src&&<img src={selected.src} alt={selected.alt} style={{width:'100%',maxHeight:150,objectFit:'contain',borderRadius:10,border:'1px solid #E8ECF4',background:'#F8FAFC',marginBottom:12}} />}
          <div style={{background:'#F8FAFC',border:'1px solid #E8ECF4',borderRadius:10,overflow:'hidden'}}>
            {[['Alt text',selected.alt||'(missing)'],['Natural size',`${selected.naturalWidth}×${selected.naturalHeight} px`],['Display size',`${selected.displayWidth}×${selected.displayHeight} px`],['Format',selected.format],['Lazy loading',selected.loading],['srcset',selected.srcset||'None']].map(([label,value],i,arr)=>(
              <div key={String(label)} style={{display:'flex',gap:8,padding:'8px 12px',borderBottom:i<arr.length-1?'1px solid #E8ECF4':'none'}}>
                <span style={{fontSize:11,color:'#9CA3AF',width:90,flexShrink:0}}>{label}</span>
                <span style={{fontSize:12,color:String(label)==='Alt text'&&!selected.alt?'#EF4444':'#111827',fontStyle:String(label)==='Alt text'&&!selected.alt?'italic':'normal',wordBreak:'break-all'}}>{value}</span>
              </div>
            ))}
          </div>
          <div style={{display:'flex',gap:8,marginTop:12}}>
            <button onClick={()=>navigator.clipboard.writeText(selected.src).then(()=>show('URL copied!','success'))} style={{flex:1,height:36,fontSize:12,border:'1.5px solid #E8ECF4',borderRadius:8,background:'#fff',cursor:'pointer',color:'#374151'}}>Copy URL</button>
            <a href={selected.src} target="_blank" rel="noreferrer" style={{flex:1,height:36,fontSize:12,fontWeight:600,background:BLUE,color:'#fff',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',textDecoration:'none'}}>Open Image</a>
          </div>
          {selected.issues.length>0&&(
            <div style={{marginTop:12,display:'flex',flexDirection:'column',gap:6}}>
              {selected.issues.map((issue,i)=>(
                <div key={i} style={{display:'flex',gap:6,padding:10,borderRadius:8,background:'#FFF5F5',border:'1px solid #FECACA',fontSize:12,color:'#B91C1C'}}>⚠ {issue}</div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          {/* Filter bar */}
          <div style={{padding:'10px 12px',borderBottom:'1px solid #E8ECF4',display:'flex',flexDirection:'column',gap:8}}>
            <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Filter by src, alt, format…"
              style={{width:'100%',height:34,padding:'0 12px',fontSize:12,border:'1.5px solid #E8ECF4',borderRadius:7,background:'#F8FAFC',outline:'none',color:'#111827',boxSizing:'border-box'}} />
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <div style={{display:'flex',gap:4}}>
                {(['order','size','name'] as const).map((s)=>(
                  <button key={s} onClick={()=>setSortBy(s)} style={{height:24,padding:'0 8px',fontSize:11,fontWeight:sortBy===s?600:400,border:`1px solid ${sortBy===s?BLUE:'#E8ECF4'}`,borderRadius:5,background:sortBy===s?'#EBF3FF':'#fff',color:sortBy===s?BLUE:'#6B7280',cursor:'pointer',textTransform:'capitalize'}}>{s}</button>
                ))}
              </div>
              <button onClick={()=>setShowMissingAlt(!showMissingAlt)}
                style={{height:24,padding:'0 8px',fontSize:11,fontWeight:showMissingAlt?600:400,border:`1px solid ${showMissingAlt?'#EF4444':'#E8ECF4'}`,borderRadius:5,background:showMissingAlt?'#FFF5F5':'#fff',color:showMissingAlt?'#EF4444':'#6B7280',cursor:'pointer'}}>
                Missing alt only
              </button>
            </div>
          </div>
          <div style={{flex:1,overflowY:'auto',padding:8,display:'flex',flexDirection:'column',gap:6}}>
            {filtered.length===0 ? (
              <div style={{textAlign:'center',padding:'30px 0',color:'#9CA3AF'}}><div style={{fontSize:13}}>No images match</div></div>
            ) : filtered.map((img,i)=>(
              <button key={i} onClick={()=>setSelected(img)}
                style={{display:'flex',alignItems:'center',gap:10,padding:10,borderRadius:9,border:'1.5px solid #E8ECF4',background:'#F8FAFC',cursor:'pointer',textAlign:'left',width:'100%'}}>
                {img.src ? (
                  <img src={img.src} alt="" style={{width:52,height:38,objectFit:'cover',borderRadius:6,border:'1px solid #E8ECF4',flexShrink:0,background:'#fff'}} />
                ) : (
                  <div style={{width:52,height:38,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:6,border:'1px solid #E8ECF4',background:'#fff',fontSize:18,flexShrink:0}}>🖼</div>
                )}
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:12,fontWeight:500,color:img.alt?'#111827':'#EF4444',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontStyle:img.alt?'normal':'italic'}}>{img.alt||'No alt text'}</div>
                  <div style={{fontSize:11,color:'#9CA3AF',marginTop:2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{img.src.split('/').pop()?.slice(0,40)}</div>
                  <div style={{display:'flex',gap:4,marginTop:4,flexWrap:'wrap'}}>
                    <span style={{fontSize:10,background:'#EBF3FF',color:BLUE,borderRadius:3,padding:'1px 5px'}}>{img.format}</span>
                    <span style={{fontSize:10,color:'#9CA3AF'}}>{img.naturalWidth}×{img.naturalHeight}</span>
                    {img.loading==='lazy'&&<span style={{fontSize:10,background:'#EFF6FF',color:'#3B82F6',borderRadius:3,padding:'1px 5px'}}>lazy</span>}
                    {img.issues.length>0&&<span style={{fontSize:10,background:'#FFF5F5',color:'#EF4444',borderRadius:3,padding:'1px 5px'}}>⚠ {img.issues.length}</span>}
                  </div>
                </div>
              </button>
            ))}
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
