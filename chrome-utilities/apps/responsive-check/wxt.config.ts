import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'ResponsiveCheck',
    description: 'Test websites at different screen sizes and viewports',
    version: '1.0.0',
    permissions: ['storage', 'windows', 'tabs', 'debugger'],
    action: {
      default_popup: 'popup.html',
      default_title: 'ResponsiveCheck',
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
