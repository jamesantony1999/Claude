import React from 'react'

export interface SliderProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  showValue?: boolean
  valueLabel?: string
}

export function Slider({ label, showValue = true, valueLabel = '', className = '', ...props }: SliderProps) {
  return (
    <div className="flex flex-col gap-1">
      {(label || showValue) && (
        <div className="flex items-center justify-between">
          {label && <span className="text-xs text-[var(--text-secondary)]">{label}</span>}
          {showValue && (
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {props.value}{valueLabel}
            </span>
          )}
        </div>
      )}
      <input
        type="range"
        {...props}
        className={[
          'w-full h-1.5 rounded-full appearance-none cursor-pointer',
          'bg-[var(--border)] accent-[var(--accent)]',
          className,
        ].join(' ')}
      />
    </div>
  )
}
