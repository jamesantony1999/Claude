import { defineConfig } from 'wxt'

export default defineConfig({
  manifest: {
    name: 'SnapMark',
    description: 'Capture visible area screenshots and annotate with arrows, text, and shapes',
    version: '1.0.0',
    permissions: ['activeTab', 'storage', 'downloads', 'scripting'],
    action: {},
  },
  vite: () => ({
    css: { postcss: { plugins: [require('tailwindcss'), require('autoprefixer')] } },
  }),
})
