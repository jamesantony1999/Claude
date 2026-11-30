import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'ConvertNow',
    description: 'Universal unit conversion tool',
    version: '1.0.0',
    permissions: ['storage'],
    action: {
      default_popup: 'popup.html',
      default_title: 'ConvertNow',
    },
  },
})
