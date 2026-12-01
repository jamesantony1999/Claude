export type ClipCategory = 'personal' | 'work' | 'email' | 'marketing' | 'development' | 'links' | 'notes'

export interface Clip {
  id: string
  title: string
  content: string
  category: ClipCategory
  pinned: boolean
  favorite: boolean
  tags: string[]
  createdAt: number
  updatedAt: number
  usageCount: number
  source: 'manual' | 'auto'
}

export interface ClipVaultSettings {
  autoCapture: boolean
  paused: boolean
  excludedHosts: string[]
}

export const DEFAULT_SETTINGS: ClipVaultSettings = {
  autoCapture: false,
  paused: false,
  excludedHosts: [],
}
