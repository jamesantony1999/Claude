export interface StorageSchema {
  version: number
}

export interface MigrationFn {
  fromVersion: number
  toVersion: number
  migrate: (data: unknown) => unknown
}
