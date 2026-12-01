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
    },
  },
})
