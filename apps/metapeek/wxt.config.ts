import { defineConfig } from 'wxt'
import { resolve } from 'path'
export default defineConfig({
  extensionApi: 'chrome',
  manifest: {
    name: 'SEO & Meta Inspector',
    description: 'SEO metadata inspector: title, meta, Open Graph, headings, structured data',
    version: '1.0.0',
    permissions: ["activeTab","scripting","storage"],
    action: { default_popup: 'popup.html', default_title: 'SEO & Meta Inspector' },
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
