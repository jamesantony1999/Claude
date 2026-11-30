# SnapMark — Architecture

## Stack
- **React 18** + **TypeScript** — popup UI and canvas annotation editor
- **WXT** — Chrome MV3 build
- **Tailwind CSS** — utility styling
- **Canvas API** — annotation rendering
- **chrome.tabs.captureVisibleTab** — viewport screenshot
- **chrome.scripting.executeScript** — region-selection overlay
- **chrome.storage.local** — capture history
- **ClipboardItem API** — image copy to clipboard

## Key files
- `src/App.tsx` — Two-view UI: capture mode (buttons) and edit mode (canvas annotation editor)

## Data flow
```
Visible capture:
  chrome.tabs.captureVisibleTab() → PNG data URL → load into <canvas>

Region capture:
  Inject overlay script → user drags selection
  → overlay sends { x, y, w, h } via chrome.runtime.sendMessage
  → captureVisibleTab() → crop canvas to selection → load into editor canvas

Annotation:
  User selects tool → mousedown/mousemove/mouseup on canvas
  → draws shape/line to offscreen canvas layer
  → undo stack: snapshot canvas state after each stroke

Export:
  canvas.toDataURL('image/png') → <a download> click (PNG)
  canvas.toDataURL('image/jpeg', 0.95) → download (JPG)
  canvas.toBlob() → ClipboardItem({ 'image/png': blob }) → clipboard
```
