import { useCallback, useEffect, useState } from 'react'
import { storageGet, storageSet } from '@bu/storage'

export function useStorage<T>(key: string, defaultValue: T): [T, (val: T) => Promise<void>, boolean] {
  const [value, setValue] = useState<T>(defaultValue)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    storageGet<T>(key).then((v) => {
      if (v !== undefined) setValue(v)
      setLoading(false)
    })
  }, [key])

  const save = useCallback(async (val: T) => {
    setValue(val)
    await storageSet(key, val)
  }, [key])

  return [value, save, loading]
}
