import React, { createContext, useContext, useState } from 'react'

interface TabsContextValue {
  active: string
  setActive: (id: string) => void
}

const TabsContext = createContext<TabsContextValue | null>(null)

function useTabs() {
  const ctx = useContext(TabsContext)
  if (!ctx) throw new Error('Tabs context missing')
  return ctx
}

export interface TabsProps {
  defaultTab: string
  children: React.ReactNode
  onChange?: (tab: string) => void
}

export function Tabs({ defaultTab, children, onChange }: TabsProps) {
  const [active, setActive] = useState(defaultTab)

  function handleChange(tab: string) {
    setActive(tab)
    onChange?.(tab)
  }

  return (
    <TabsContext.Provider value={{ active, setActive: handleChange }}>
      <div>{children}</div>
    </TabsContext.Provider>
  )
}

export interface TabListProps {
  children: React.ReactNode
}

export function TabList({ children }: TabListProps) {
  return (
    <div
      role="tablist"
      className="flex gap-1 p-1 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border)]"
    >
      {children}
    </div>
  )
}

export interface TabProps {
  id: string
  children: React.ReactNode
}

export function Tab({ id, children }: TabProps) {
  const { active, setActive } = useTabs()
  const isActive = active === id

  return (
    <button
      role="tab"
      aria-selected={isActive}
      onClick={() => setActive(id)}
      className={[
        'flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-100',
        isActive
          ? 'bg-[var(--bg-primary)] text-[var(--accent)] shadow-sm'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export interface TabPanelProps {
  id: string
  children: React.ReactNode
}

export function TabPanel({ id, children }: TabPanelProps) {
  const { active } = useTabs()
  if (active !== id) return null
  return (
    <div role="tabpanel" className="mt-3">
      {children}
    </div>
  )
}
