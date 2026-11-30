# PageCapture — Architecture

## Stack
- **React 18** + **TypeScript** — popup UI
- **WXT** — Chrome MV3 build
- **Tailwind CSS** — utility styling
- **Canvas API** — image stitching for full-page captures
- **chrome.tabs.captureVisibleTab** — per-step screenshot
- **chrome.scripting.executeScript** — scroll control and dimension reading
- **chrome.storage.local** — capture history

## Key files
- `src/App.tsx` — Capture/History tabs, capture functions, `stitchImages()`, download/copy helpers

## Data flow — Visible capture
```
captureVisibleTab(undefined, { format: 'png' }) → PNG data URL → preview + history
```

## Data flow — Full-page capture
```
executeScript: get { scrollHeight, viewportHeight, viewportWidth, devicePixelRatio }
for i in 0..steps:
  executeScript: window.scrollTo(0, i * viewportHeight)
  sleep 350ms  ← allow page paint
  captureVisibleTab() → captures[i]
  setProgress(%)
executeScript: window.scrollTo(0, 0)  ← reset scroll
stitchImages(captures, viewportHeight, scrollHeight, viewportWidth, dpr)
  → allocate canvas (width × min(scrollHeight*dpr, 32000))
  → draw each slice at y = i * pvh
  → last slice: calculate srcY offset to avoid black strip
  → canvas.toDataURL('image/png')
```

## Canvas height cap
`Math.min(ph, 32000)` where `ph = scrollHeight * dpr`. Pages taller than 32000 physical pixels are truncated at that limit.
