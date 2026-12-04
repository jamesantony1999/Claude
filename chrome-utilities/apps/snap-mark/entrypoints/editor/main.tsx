import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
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
      chrome.storage.session.remove(PENDING_CAPTURE_KEY)
    })
  }, [])

  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, fontSize: 13, color: '#6B7280', background: '#fff', minHeight: '100vh' }}>
        No capture found. Close this tab and try selecting a region again from the SnapMark toolbar icon.
      </div>
    )
  }

  if (!screenshot) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, fontSize: 13, color: '#6B7280', background: '#fff', minHeight: '100vh' }}>Loading capture…</div>
  }

  return <EditorView screenshot={screenshot} />
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <EditorPage />
  </React.StrictMode>
)
