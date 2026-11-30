export type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E }

export type Maybe<T> = T | null | undefined

export interface Timestamped {
  createdAt: number
  updatedAt: number
}

export interface WithId {
  id: string
}

export type SortOrder = 'asc' | 'desc'

export interface PaginationOptions {
  limit?: number
  offset?: number
}
