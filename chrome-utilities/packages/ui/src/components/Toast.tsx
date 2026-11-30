import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastMessage {
  id: string
  message: string
  type: ToastType
  duration?: number
}

interface ToastContextValue {
  show: (message: string, type?: ToastType, duration?: number) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('ToastProvider missing')
  return ctx
}

const typeClasses: Record<ToastType, string> = {
  success: 'bg-green-500',
  error: 'bg-red-500',
  info: 'bg-[var(--accent)]',
  warning: 'bg-amber-500',
}

const typeIcons: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
  warning: '⚠',
}

function ToastItem({ toast, onDone }: { toast: ToastMessage; onDone: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDone(toast.id), toast.duration ?? 3000)
    return () => clearTimeout(timer)
  }, [toast, onDone])

  return (
    <div
      className={[
        'flex items-center gap-2 px-3 py-2 rounded-lg text-white text-xs font-medium shadow-lg',
        'animate-in slide-in-from-bottom-2 duration-200',
        typeClasses[toast.type],
      ].join(' ')}
    >
      <span>{typeIcons[toast.type]}</span>
      <span>{toast.message}</span>
      <button
        onClick={() => onDone(toast.id)}
        className="ml-1 opacity-80 hover:opacity-100"
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const counter = useRef(0)

  const show = useCallback((message: string, type: ToastType = 'info', duration = 3000) => {
    const id = `toast-${++counter.current}`
    setToasts((prev) => [...prev, { id, message, type, duration }])
  }, [])

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-1.5 items-center pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onDone={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
