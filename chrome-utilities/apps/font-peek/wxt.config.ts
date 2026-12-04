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
