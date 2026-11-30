# FontPeek — Architecture

## Stack
- **React 18** + **TypeScript** — popup UI
- **WXT** — Chrome MV3 build (service worker + popup)
- **Tailwind CSS** — utility styling
- **chrome.scripting.executeScript** — page-context injection
- **chrome.storage.local** — history persistence

## Key files
- `src/types.ts` — `FontInfo` interface (12 CSS properties + element + timestamp)
- `src/App.tsx` — Popup UI with Start/Stop button, property cards, history tab, export

## Data flow
```
User clicks "Start Inspecting"
  → App.tsx injects startInspection() into page via chrome.scripting.executeScript
  → Page script adds mousemove/click listeners
  → On hover: reads getComputedStyle(), sends FONT_INFO message via chrome.runtime.sendMessage
  → App.tsx receives message, displays FontInfo cards
  → On Stop: injects stopInspection() to remove listeners
  → FontInfo saved to chrome.storage.local history
```

## Injection pattern
Functions are passed as `func:` parameter to `executeScript` — they run in page context, not extension context. This avoids `eval()` and content script conflicts.
