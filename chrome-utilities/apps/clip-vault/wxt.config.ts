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
    },
  },
})
