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
      default_icon: { '16': 'icons/16.png', '48': 'icons/48.png' },
    },
    icons: {
      '16': 'icons/16.png',
      '32': 'icons/32.png',
      '48': 'icons/48.png',
      '128': 'icons/128.png',
    },
  },
})
