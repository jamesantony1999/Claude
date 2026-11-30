import React, { useState } from 'react'

interface Props {
  content: string
  children: React.ReactNode
}

export function Tooltip({ content, children }: Props) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative inline-flex" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-xs bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg shadow-lg whitespace-nowrap z-50 text-[var(--text-primary)]">
          {content}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[var(--border)]" />
        </div>
      )}
    </div>
  )
}
