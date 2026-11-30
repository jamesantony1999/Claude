export interface Bookmark {
  id: string
  url: string
  title: string
  description: string
  notes: string
  collection: string
  tags: string[]
  favorite: boolean
  createdAt: number
  updatedAt: number
}

export interface Collection {
  id: string
  name: string
  color: string
  createdAt: number
}

export const DEFAULT_COLLECTION = 'Uncategorized'
