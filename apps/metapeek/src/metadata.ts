export interface PageMetadata {
  title: string
  description: string
  canonical: string
  robots: string
  viewport: string
  charset: string
  lang: string
  ogTitle: string
  ogDescription: string
  ogImage: string
  ogUrl: string
  ogType: string
  ogSiteName: string
  twitterCard: string
  twitterTitle: string
  twitterDescription: string
  twitterImage: string
  twitterSite: string
  keywords: string
  author: string
  themeColor: string
  headings: { level: number; text: string }[]
  imageCount: number
  linkCount: number
  wordCount: number
  schemaTypes: string[]
  hreflang: { lang: string; href: string }[]
  issues: string[]
}

export function extractMetadata(): PageMetadata {
  const getMeta = (name: string) => {
    const el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null
    return el?.content ?? ''
  }
  const getOg = (prop: string) => {
    const el = document.querySelector(`meta[property="og:${prop}"]`) as HTMLMetaElement | null
    return el?.content ?? ''
  }
  const getTwitter = (name: string) => {
    const el = document.querySelector(`meta[name="twitter:${name}"]`) as HTMLMetaElement | null
    return el?.content ?? ''
  }

  const canonical = (document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null)?.href ?? ''
  const charsetEl = document.querySelector('meta[charset]') as HTMLMetaElement | null
  const charset = charsetEl?.getAttribute('charset') ?? ''
  const lang = document.documentElement.lang ?? ''

  const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).slice(0, 20).map((el) => ({
    level: parseInt(el.tagName.slice(1)),
    text: (el.textContent ?? '').trim().slice(0, 80),
  }))

  const schemaTypes: string[] = []
  document.querySelectorAll('script[type="application/ld+json"]').forEach((el) => {
    try {
      const data = JSON.parse(el.textContent ?? '{}')
      const types = Array.isArray(data) ? data.map((d) => d['@type']).filter(Boolean) : [data['@type']].filter(Boolean)
      schemaTypes.push(...types)
    } catch { /* ignore */ }
  })

  const hreflang: { lang: string; href: string }[] = Array.from(
    document.querySelectorAll('link[rel="alternate"][hreflang]')
  ).map((el) => ({ lang: el.getAttribute('hreflang') ?? '', href: (el as HTMLLinkElement).href }))

  const bodyText = document.body?.innerText ?? ''
  const wordCount = bodyText.split(/\s+/).filter((w) => w.length > 0).length

  const issues: string[] = []
  const title = document.title ?? ''
  const description = getMeta('description')
  if (!title) issues.push('Missing page title')
  else if (title.length > 60) issues.push(`Title too long (${title.length} chars, recommended ≤60)`)
  else if (title.length < 10) issues.push(`Title too short (${title.length} chars, recommended ≥10)`)
  if (!description) issues.push('Missing meta description')
  else if (description.length > 160) issues.push(`Description too long (${description.length} chars, recommended ≤160)`)
  else if (description.length < 50) issues.push(`Description too short (${description.length} chars, recommended ≥50)`)
  if (!canonical) issues.push('No canonical URL')
  if (!getOg('title')) issues.push('Missing og:title')
  if (!getOg('description')) issues.push('Missing og:description')
  if (!getOg('image')) issues.push('Missing og:image')
  const h1s = headings.filter((h) => h.level === 1)
  if (h1s.length === 0) issues.push('No H1 heading found')
  else if (h1s.length > 1) issues.push(`Multiple H1 headings (${h1s.length})`)

  return {
    title,
    description,
    canonical,
    robots: getMeta('robots'),
    viewport: getMeta('viewport'),
    charset,
    lang,
    ogTitle: getOg('title'),
    ogDescription: getOg('description'),
    ogImage: getOg('image'),
    ogUrl: getOg('url'),
    ogType: getOg('type'),
    ogSiteName: getOg('site_name'),
    twitterCard: getTwitter('card'),
    twitterTitle: getTwitter('title'),
    twitterDescription: getTwitter('description'),
    twitterImage: getTwitter('image'),
    twitterSite: getTwitter('site'),
    keywords: getMeta('keywords'),
    author: getMeta('author'),
    themeColor: getMeta('theme-color'),
    headings,
    imageCount: document.images.length,
    linkCount: document.links.length,
    wordCount,
    schemaTypes,
    hreflang,
    issues,
  }
}
