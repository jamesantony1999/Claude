# PixelRuler — Architecture

## Stack
- **React 18** + **TypeScript** — popup UI
- **WXT** — Chrome MV3 build
- **Tailwind CSS** — utility styling
- **chrome.scripting.executeScript** — ruler overlay injection
- **chrome.storage.local** — mode preference

## Key files
- `src/App.tsx` — Mode selector (Element / Distance), activation buttons, instructions

## Data flow
```
User clicks "Measure Element"
  → App.tsx injects startRuler('element') via chrome.scripting.executeScript
  → window.close() — popup closes so user can interact with page
  → Injected script:
      mousemove → getBoundingClientRect on target element
                  getComputedStyle for margin/padding
                → updates floating info overlay
      Escape → removes overlay and event listeners
User clicks "Measure Distance"
  → Injects startRuler('distance')
  → click #1 → records point A
  → click #2 → records point B
              → draws dashed SVG line + distance label
  → Escape → cleans up
```

## Overlay pattern
Ruler UI is rendered into a Shadow DOM root attached to `document.body` to avoid CSS conflicts with the page. The overlay is `pointer-events: none` except for the click capture layer in distance mode.
