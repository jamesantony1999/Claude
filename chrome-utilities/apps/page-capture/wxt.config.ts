import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'PageCapture',
    description: 'Capture full-page screenshots and export them',
    version: '1.0.0',
    permissions: ['activeTab', 'scripting', 'storage', 'downloads', 'tabs'],
    action: {
      default_popup: 'popup.html',
      default_title: 'PageCapture',
    },
  },
})
