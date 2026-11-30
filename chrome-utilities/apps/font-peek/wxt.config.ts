import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'FontPeek',
    description: 'Inspect typography on any webpage',
    version: '1.0.0',
    permissions: ['activeTab', 'scripting', 'storage'],
    action: {
      default_popup: 'popup.html',
      default_title: 'FontPeek',
    },
  },
})
