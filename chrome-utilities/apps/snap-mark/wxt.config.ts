import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'SnapMark',
    description: 'Capture visible area screenshots and annotate with arrows, text, and shapes',
    version: '1.0.0',
    permissions: ['activeTab', 'storage', 'downloads', 'scripting'],
    action: {},
    icons: {
      '16': 'icons/16.png',
      '32': 'icons/32.png',
      '48': 'icons/48.png',
      '128': 'icons/128.png',
    },
  },
  vite: () => ({
    css: { postcss: { plugins: [require('tailwindcss'), require('autoprefixer')] } },
  }),
})
