import { defineConfig } from 'wxt'
import { resolve } from 'path'
export default defineConfig({
  extensionApi: 'chrome',
  manifest: {
    name: 'ImageInspect',
    description: 'Inspect webpage image assets: dimensions, alt text, formats and inventory',
    version: '1.0.0',
    permissions: ["activeTab","scripting","storage"],
    action: { default_popup: 'popup.html', default_title: 'ImageInspect' },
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
