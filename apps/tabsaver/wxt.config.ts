import { defineConfig } from 'wxt'
import { resolve } from 'path'
export default defineConfig({
  extensionApi: 'chrome',
  manifest: {
    name: 'TabSaver',
    description: 'Save, restore and manage browser sessions and tab groups',
    version: '1.0.0',
    permissions: ["tabs","windows","storage"],
    action: { default_popup: 'popup.html', default_title: 'TabSaver' },
    icons: {
      '16': 'icons/16.png',
      '32': 'icons/32.png',
      '48': 'icons/48.png',
      '128': 'icons/128.png',
    },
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
