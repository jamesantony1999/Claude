import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

interface Toast { id: string; message: string; type: 'success' | 'error' | 'info'; duration: number }
interface ToastCtx { show: (message: string, type?: Toast['type'], duration?: number) => void }

const Ctx = createContext<ToastCtx>({ show: () => {} })

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const remove = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id))
    const timer = timers.current.get(id)
    if (timer) { clearTimeout(timer); timers.current.delete(id) }
  }, [])

  const show = useCallback((message: string, type: Toast['type'] = 'success', duration = 2800) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-3), { id, message, type, duration }])
    const timer = setTimeout(() => remove(id), duration)
    timers.current.set(id, timer)
  }, [remove])

  useEffect(() => () => { timers.current.forEach(clearTimeout) }, [])

  const bg: Record<Toast['type'], string> = { success: '#10B981', error: '#EF4444', info: '#3B82F6' }

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div style={{ position: 'fixed', bottom: 12, right: 12, left: 12, display: 'flex', flexDirection: 'column', gap: 6, zIndex: 9999 }}>
        {toasts.map((t) => (
          <div key={t.id} onClick={() => remove(t.id)}
            style={{ background: bg[t.type], color: '#fff', padding: '8px 12px', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
            {t.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export function useToast() { return useContext(Ctx) }
