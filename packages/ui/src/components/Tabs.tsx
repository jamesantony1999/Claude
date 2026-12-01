import React, { createContext, useContext, useState } from 'react'

const Ctx = createContext<{ active: string; set: (v: string) => void }>({ active: '', set: () => {} })

export function Tabs({ defaultTab, children }: { defaultTab: string; children: React.ReactNode }) {
  const [active, set] = useState(defaultTab)
  return <Ctx.Provider value={{ active, set }}>{children}</Ctx.Provider>
}

export function TabList({ children }: { children: React.ReactNode }) {
  return <div className="flex border-b border-[var(--border)]">{children}</div>
}

export function Tab({ id, children }: { id: string; children: React.ReactNode }) {
  const { active, set } = useContext(Ctx)
  return (
    <button onClick={() => set(id)}
      className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${active === id ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
      {children}
    </button>
  )
}

export function TabPanel({ id, children }: { id: string; children: React.ReactNode }) {
  const { active } = useContext(Ctx)
  return active === id ? <>{children}</> : null
}
