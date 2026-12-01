export interface TextStats {
  wordCount: number
  charCount: number
  charCountNoSpaces: number
  sentenceCount: number
  paragraphCount: number
  lineCount: number
  readingTimeMin: number
  speakingTimeMin: number
  avgWordLength: number
  uniqueWords: number
  longestWord: string
}

export interface KeywordEntry {
  word: string
  count: number
  density: number
}

const READING_WPM = 238
const SPEAKING_WPM = 130

export function analyzeText(text: string): TextStats {
  if (!text.trim()) {
    return {
      wordCount: 0, charCount: 0, charCountNoSpaces: 0, sentenceCount: 0,
      paragraphCount: 0, lineCount: 0, readingTimeMin: 0, speakingTimeMin: 0,
      avgWordLength: 0, uniqueWords: 0, longestWord: '',
    }
  }

  const charCount = [...text].length // Unicode-safe
  const charCountNoSpaces = [...text].filter((c) => !/\s/.test(c)).length
  const lineCount = text.split('\n').length

  // Word segmentation using Intl.Segmenter when available, with whitespace fallback
  const words = segmentWords(text)
  const wordCount = words.length

  // Sentence count: split on sentence-ending punctuation
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0)
  const sentenceCount = sentences.length

  // Paragraphs: separated by one or more blank lines
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0)
  const paragraphCount = paragraphs.length

  const readingTimeMin = wordCount / READING_WPM
  const speakingTimeMin = wordCount / SPEAKING_WPM

  const wordLengths = words.map((w) => [...w].length)
  const avgWordLength = wordCount > 0 ? wordLengths.reduce((a, b) => a + b, 0) / wordCount : 0

  const uniqueWords = new Set(words.map((w) => w.toLowerCase())).size
  const longestWord = words.reduce((a, b) => ([...b].length > [...a].length ? b : a), '')

  return {
    wordCount, charCount, charCountNoSpaces, sentenceCount,
    paragraphCount, lineCount,
    readingTimeMin: Math.round(readingTimeMin * 10) / 10,
    speakingTimeMin: Math.round(speakingTimeMin * 10) / 10,
    avgWordLength: Math.round(avgWordLength * 10) / 10,
    uniqueWords, longestWord,
  }
}

function segmentWords(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const seg = new (Intl as typeof Intl & { Segmenter: new (locale?: string, opts?: object) => { segment: (s: string) => Iterable<{ segment: string; isWordLike?: boolean }> } }).Segmenter(undefined, { granularity: 'word' })
      const segments = [...seg.segment(text)]
      return segments.filter((s) => s.isWordLike).map((s) => s.segment)
    } catch {
      // fall through to whitespace split
    }
  }
  // Fallback: split on whitespace, strip punctuation
  return text.split(/\s+/).filter((w) => /\w/.test(w)).map((w) => w.replace(/^[^\w]+|[^\w]+$/g, ''))
}

export function getKeywords(text: string, minLength = 3, topN = 20): KeywordEntry[] {
  const words = segmentWords(text)
  if (words.length === 0) return []

  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
    'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'this', 'that', 'these', 'those',
    'it', 'its', 'i', 'you', 'he', 'she', 'we', 'they', 'my', 'your',
    'his', 'her', 'our', 'their', 'not', 'no', 'so', 'if',
  ])

  const freq = new Map<string, number>()
  for (const word of words) {
    const lower = word.toLowerCase()
    if ([...lower].length >= minLength && !stopWords.has(lower) && /\p{L}/u.test(lower)) {
      freq.set(lower, (freq.get(lower) ?? 0) + 1)
    }
  }

  const total = words.length
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word, count]) => ({ word, count, density: Math.round((count / total) * 1000) / 10 }))
}

export const SOCIAL_LIMITS = [
  { platform: 'Twitter/X', limit: 280 },
  { platform: 'Instagram Caption', limit: 2200 },
  { platform: 'Facebook Post', limit: 63206 },
  { platform: 'LinkedIn Post', limit: 3000 },
  { platform: 'YouTube Title', limit: 100 },
  { platform: 'YouTube Description', limit: 5000 },
  { platform: 'SMS', limit: 160 },
] as const

export const SEO_LIMITS = {
  title: { min: 50, max: 60 },
  description: { min: 120, max: 160 },
} as const

export function formatReadingTime(minutes: number): string {
  if (minutes < 1) return `${Math.round(minutes * 60)}s read`
  const m = Math.floor(minutes)
  const s = Math.round((minutes - m) * 60)
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}
