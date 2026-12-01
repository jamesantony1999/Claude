import { defineConfig } from 'wxt'
import { resolve } from 'path'

export default defineConfig({
  extensionApi: 'chrome',
  manifest: {
    name: 'WordCounter Pro',
    description: 'Professional text analysis: word count, readability stats, keyword density, and social media character limits.',
    version: '1.0.0',
    permissions: ['storage', 'contextMenus'],
    action: { default_popup: 'popup.html', default_title: 'WordCounter Pro' },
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
