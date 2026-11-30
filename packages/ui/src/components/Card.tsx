import React from 'react'

interface Props {
  children: React.ReactNode
  className?: string
  onClick?: () => void
}

export function Card({ children, className = '', onClick }: Props) {
  return (
    <div onClick={onClick}
      className={`bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl p-3 ${onClick ? 'cursor-pointer hover:border-[var(--accent)] transition-colors' : ''} ${className}`}>
      {children}
    </div>
  )
}
