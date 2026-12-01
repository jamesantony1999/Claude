import React, { useState, useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import './main.css'

const STATE_KEY = 'fg-state'

interface FGState {
  phase: 'idle' | 'focus' | 'break'
  alarmEnd: number | null
}

function getRemainingSeconds(alarmEnd: number | null): number {
  if (!alarmEnd) return 0
  return Math.max(0, Math.floor((alarmEnd - Date.now()) / 1000))
}

function formatTime(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60)
  const s = Math.max(0, seconds) % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function BlockedPage() {
  const [domain, setDomain] = useState('')
  const [remaining, setRemaining] = useState(0)
  const [allowing, setAllowing] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setDomain(params.get('domain') ?? '')

    const tick = () => {
      chrome.storage.local.get(STATE_KEY).then((r) => {
        const state = r[STATE_KEY] as FGState | undefined
        setRemaining(getRemainingSeconds(state?.alarmEnd ?? null))
      })
    }
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [])

  async function openFocusGuard() {
    const win = await chrome.windows.getCurrent()
    if (win.id !== undefined) await chrome.sidePanel.open({ windowId: win.id })
  }

  async function allowTemporarily() {
    setAllowing(true)
    try {
      await chrome.runtime.sendMessage({ type: 'fg-temp-allow', domain })
      window.location.href = `https://${domain}`
    } finally {
      setAllowing(false)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--bg-primary)] p-8 text-center">
      <div className="h-14 w-14 rounded-2xl bg-red-500 flex items-center justify-center text-white text-2xl font-bold mb-4">F</div>
      <h1 className="text-lg font-semibold text-[var(--text-primary)] mb-1">This site is blocked</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-1">
        <span className="font-mono">{domain}</span> is on your FocusGuard blocklist.
      </p>
      <p className="text-xs text-[var(--text-tertiary)] mb-6">
        Focus session ends in <span className="font-mono font-semibold">{formatTime(remaining)}</span>
      </p>
      <div className="flex gap-3">
        <button
          onClick={openFocusGuard}
          className="h-9 px-4 text-sm font-medium rounded-lg bg-[var(--accent)] text-white hover:opacity-90"
        >
          ← Return to Focus
        </button>
        <button
          onClick={allowTemporarily}
          disabled={allowing}
          className="h-9 px-4 text-sm font-medium rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
        >
          Allow for 5 minutes
        </button>
      </div>
      <p className="text-xs text-[var(--text-tertiary)] mt-6 max-w-xs">
        This block applies only while a focus session is active. It isn't bypass-proof — it's a
        commitment device, not a security control.
      </p>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('app')!).render(<BlockedPage />)
