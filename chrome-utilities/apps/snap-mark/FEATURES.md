# SnapMark — Features

- **Visible capture** — `chrome.tabs.captureVisibleTab` captures the current viewport at native DPR
- **Region select** — Injected overlay lets user drag a selection rectangle; only the selected region is captured
- **Annotation tools** — Arrow, rectangle, circle, line, freehand pen, highlight (semi-transparent), blur
- **Color picker** — Choose any annotation color
- **Stroke width** — Adjustable line thickness for drawing tools
- **Undo** — Step back through annotation history
- **Download PNG** — Save annotated image as a lossless PNG
- **Download JPG** — Save annotated image as a compressed JPEG (95% quality)
- **Copy to clipboard** — Copy annotated image directly to clipboard via ClipboardItem API
- **Capture history** — Last 10 captures stored locally with thumbnails
- **Non-destructive** — Original capture is never modified; annotations are drawn on a canvas layer
