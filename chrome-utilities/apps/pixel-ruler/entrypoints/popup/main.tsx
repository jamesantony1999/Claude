import React from 'react'
import { createRoot } from 'react-dom/client'
import { ToastProvider } from '@chrome-utils/ui'
import App from '../../src/App'
import '../../src/index.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </React.StrictMode>
)
