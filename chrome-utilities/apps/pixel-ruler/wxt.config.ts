import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'PixelRuler',
    description: 'Measure distances and element sizes on any webpage',
    version: '1.0.0',
    permissions: ['activeTab', 'scripting', 'storage'],
    action: {
      default_popup: 'popup.html',
      default_title: 'PixelRuler',
    },
  },
})
