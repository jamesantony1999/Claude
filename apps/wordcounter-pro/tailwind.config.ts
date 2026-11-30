import type { Config } from 'tailwindcss'

export default {
  content: ['./entrypoints/**/*.{html,tsx,ts}', './src/**/*.{tsx,ts}', '../../packages/ui/src/**/*.{tsx,ts}'],
  theme: { extend: {} },
  plugins: [],
} satisfies Config
