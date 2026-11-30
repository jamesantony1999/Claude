export function createChromeMock() {
  const storage: Record<string, unknown> = {}

  return {
    storage: {
      local: {
        get: async (key: string | string[] | null) => {
          if (key === null) return { ...storage }
          if (typeof key === 'string') return { [key]: storage[key] }
          return Object.fromEntries(key.map((k) => [k, storage[k]]))
        },
        set: async (items: Record<string, unknown>) => {
          Object.assign(storage, items)
        },
        remove: async (key: string | string[]) => {
          const keys = Array.isArray(key) ? key : [key]
          for (const k of keys) delete storage[k]
        },
        clear: async () => {
          for (const k of Object.keys(storage)) delete storage[k]
        },
      },
    },
    runtime: {
      sendMessage: async () => undefined,
      onMessage: {
        addListener: () => {},
        removeListener: () => {},
      },
    },
    tabs: {
      query: async () => [],
      get: async () => null,
      update: async () => null,
    },
  }
}
