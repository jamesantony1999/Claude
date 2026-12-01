import { defineConfig } from 'wxt'
import { resolve } from 'path'

export default defineConfig({
  extensionApi: 'chrome',
  manifest: {
    name: 'FocusGuard',
    description: 'Pomodoro timer, focus sessions, and website blocklist for productivity.',
    version: '1.0.0',
    permissions: ['storage', 'alarms', 'notifications', 'declarativeNetRequest', 'sidePanel'],
    host_permissions: [],
    action: { default_title: 'FocusGuard' },
    side_panel: { default_path: 'sidepanel.html' },
    web_accessible_resources: [{ resources: ['blocked.html'], matches: ['<all_urls>'] }],
  },
  vite: () => ({
    resolve: {
      alias: {
        '@bu/ui': resolve(__dirname, '../../packages/ui/src/index.ts'),
        '@bu/storage': resolve(__dirname, '../../packages/storage/src/index.ts'),
        '@bu/hooks': resolve(__dirname, '../../packages/hooks/src/index.ts'),
        '@bu/utils': resolve(__dirname, '../../packages/utils/src/index.ts'),
        '@bu/config': resolve(__dirname, '../../packages/config/src/index.ts'),
      },
    },
  }),
})
