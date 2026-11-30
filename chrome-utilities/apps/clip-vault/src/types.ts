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
}
