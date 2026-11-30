import React from 'react'

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'ghost' | 'solid'
}

const sizeClasses = {
  sm: 'h-6 w-6 rounded-md',
  md: 'h-8 w-8 rounded-lg',
  lg: 'h-9 w-9 rounded-lg',
}

export function IconButton({
  label,
  size = 'md',
  variant = 'ghost',
  className = '',
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      aria-label={label}
      title={label}
      className={[
        'inline-flex items-center justify-center transition-all duration-100',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'ghost'
          ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
          : 'bg-[var(--accent)] text-white hover:opacity-90',
        sizeClasses[size],
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
