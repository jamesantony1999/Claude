# ConvertNow — Architecture

## Stack
- **React 18** + **TypeScript** — popup UI
- **WXT** (Vite-based) — Chrome MV3 extension build
- **Tailwind CSS** — utility-first styling with CSS custom properties for theming
- **chrome.storage.local** — persistent preferences and history

## Key files
- `src/conversions.ts` — Pure conversion engine. Each unit defines `toBase`/`fromBase` functions; `convert(value, from, to, category)` chains them through a canonical base unit. No side effects.
- `src/App.tsx` — Single-page popup: category selector grid, unit dropdowns, value input, precision slider, history tab.

## Data flow
```
User types value
  → App.tsx calls convert(value, fromUnit, toUnit, category)
  → conversions.ts: value → base unit → target unit
  → Result displayed
  → On change: chrome.storage.local updated with new preferences
```

## Conversion engine pattern
Each unit object: `{ id, label, toBase: (v) => v * factor, fromBase: (v) => v / factor }`. Temperature uses non-linear functions instead of a linear factor.
