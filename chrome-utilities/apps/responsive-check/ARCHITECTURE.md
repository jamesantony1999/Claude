# ResponsiveCheck — Architecture

## Stack
- **React 18** + **TypeScript** — popup UI
- **WXT** — Chrome MV3 build
- **Tailwind CSS** — utility styling
- **chrome.windows** — create/resize windows
- **chrome.tabs** — query active tab URL
- **chrome.storage.local** — custom preset persistence

## Key files
- `src/presets.ts` — Array of 7 built-in `DevicePreset` objects (name, width, height)
- `src/App.tsx` — Dimension inputs, preset grid, open/resize actions, custom preset management

## Data flow
```
User selects preset or types dimensions
  → App state: width, height updated
  → "Open Preview Window" clicked
      → chrome.tabs.query({ active: true }) → get current URL
      → chrome.windows.create({ url, width, height, type: 'popup' })
  → "Resize This Window" clicked
      → chrome.windows.getCurrent() → get current window ID
      → chrome.windows.update(windowId, { width, height })
  → "Save Custom Preset" clicked
      → chrome.storage.local.set with updated presets array
```
