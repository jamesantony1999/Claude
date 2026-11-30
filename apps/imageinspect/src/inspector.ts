export interface ImageInfo {
  src: string
  alt: string
  title: string
  width: number
  height: number
  naturalWidth: number
  naturalHeight: number
  displayWidth: number
  displayHeight: number
  loading: string
  decoding: string
  fetchPriority: string
  isLazy: boolean
  hasAlt: boolean
  isDecorative: boolean
  srcset: string
  sizes: string
  fileExt: string
  estimatedBytes: number | null
}

export interface InspectResult {
  images: ImageInfo[]
  totalCount: number
  missingAltCount: number
  lazyCount: number
  issues: string[]
}

export function inspectImages(): InspectResult {
  const imgs = Array.from(document.images)

  const images: ImageInfo[] = imgs.map((img) => {
    const src = img.currentSrc || img.src || img.getAttribute('src') || ''
    const fileExt = src.split('?')[0].split('.').pop()?.toLowerCase() ?? ''
    const isLazy = img.loading === 'lazy' || img.getAttribute('data-lazy') !== null || img.getAttribute('data-src') !== null
    const hasAlt = img.hasAttribute('alt')
    const isDecorative = img.alt === '' && hasAlt

    return {
      src,
      alt: img.alt,
      title: img.title,
      width: img.width,
      height: img.height,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      displayWidth: img.offsetWidth,
      displayHeight: img.offsetHeight,
      loading: img.loading || 'eager',
      decoding: img.decoding || 'auto',
      fetchPriority: img.getAttribute('fetchpriority') ?? '',
      isLazy,
      hasAlt,
      isDecorative,
      srcset: img.srcset || '',
      sizes: img.sizes || '',
      fileExt,
      estimatedBytes: null,
    }
  })

  const missingAltCount = images.filter((i) => !i.hasAlt).length
  const lazyCount = images.filter((i) => i.isLazy).length

  const issues: string[] = []
  if (missingAltCount > 0) issues.push(`${missingAltCount} image${missingAltCount > 1 ? 's' : ''} missing alt attribute`)
  const oversized = images.filter((i) => i.naturalWidth > 0 && i.displayWidth > 0 && i.naturalWidth > i.displayWidth * 2)
  if (oversized.length > 0) issues.push(`${oversized.length} image${oversized.length > 1 ? 's' : ''} appear oversized (naturalWidth > 2× displayWidth)`)
  const noSrcset = images.filter((i) => !i.srcset && i.naturalWidth > 400)
  if (noSrcset.length > 0) issues.push(`${noSrcset.length} large image${noSrcset.length > 1 ? 's' : ''} without srcset`)

  return { images, totalCount: images.length, missingAltCount, lazyCount, issues }
}

export function formatDimensions(w: number, h: number): string {
  if (!w && !h) return 'unknown'
  return `${w}×${h}`
}

export function getFilename(src: string): string {
  try { return new URL(src).pathname.split('/').pop() ?? src } catch { return src.split('/').pop() ?? src }
}
