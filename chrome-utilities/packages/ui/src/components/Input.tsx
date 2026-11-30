import React from 'react'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  fullWidth?: boolean
}

export function Input({ label, error, hint, fullWidth = false, className = '', id, ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className={fullWidth ? 'w-full' : ''}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...props}
        className={[
          'h-8 px-2.5 text-sm bg-[var(--bg-secondary)] text-[var(--text-primary)]',
          'border rounded-lg transition-colors duration-100',
          'placeholder:text-[var(--text-tertiary)]',
          'focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          error
            ? 'border-red-500 focus:ring-red-500'
            : 'border-[var(--border)] hover:border-[var(--border-strong)]',
          fullWidth ? 'w-full' : '',
          className,
        ].join(' ')}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      {hint && !error && <p className="mt-1 text-xs text-[var(--text-tertiary)]">{hint}</p>}
    </div>
  )
}
