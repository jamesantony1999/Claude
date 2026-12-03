import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'ClipVault',
    description: 'Private local clipboard and snippet manager',
    version: '1.0.0',
    permissions: ['storage', 'contextMenus', 'clipboardWrite', 'activeTab'],
    optional_host_permissions: ['<all_urls>'],
    action: {
      default_popup: 'popup.html',
      default_title: 'ClipVault',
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
