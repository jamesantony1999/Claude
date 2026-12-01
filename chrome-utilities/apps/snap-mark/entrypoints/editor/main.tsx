import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { ToastProvider } from '@chrome-utils/ui'
import EditorView from '../../src/EditorView'
import '../../src/index.css'

const PENDING_CAPTURE_KEY = 'snapmark-pending-capture'

function EditorPage() {
  const [screenshot, setScreenshot] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    chrome.storage.session.get(PENDING_CAPTURE_KEY).then((r) => {
      const dataUrl = r[PENDING_CAPTURE_KEY] as string | undefined
      if (!dataUrl) { setError(true); return }
      setScreenshot(dataUrl)
      // Clear it immediately — this is a one-shot handoff, not persistent storage.
      chrome.storage.session.remove(PENDING_CAPTURE_KEY)
    })
  }, [])

  if (error) {
    return (
      <div className="flex items-center justify-center p-10 text-sm text-[var(--text-secondary)]">
        No capture found. Close this tab and try selecting a region again from the SnapMark toolbar icon.
      </div>
    )
  }

  if (!screenshot) {
    return <div className="flex items-center justify-center p-10 text-sm text-[var(--text-secondary)]">Loading capture…</div>
  }

  return <EditorView screenshot={screenshot} />
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <EditorPage />
    </ToastProvider>
  </React.StrictMode>
)
