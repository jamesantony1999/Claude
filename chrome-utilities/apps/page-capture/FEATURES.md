# PageCapture — Features

- **Visible capture** — `chrome.tabs.captureVisibleTab` for a fast single viewport screenshot
- **Full-page capture** — Scroll-and-stitch: scrolls through the entire page height, capturing each viewport slice, then stitches them into a single image on a Canvas
- **Progress bar** — Shows percentage completion during multi-step full-page capture
- **Canvas height cap** — Respects the browser's 32,000px canvas height limit; long pages are capped at that height
- **DPR-aware** — Uses `window.devicePixelRatio` for accurate physical pixel dimensions
- **Custom filename** — User-editable filename prefix for downloaded files
- **Download PNG** — Save as lossless PNG
- **Download JPG** — Save as compressed JPEG (95% quality)
- **Copy to clipboard** — Copy image via ClipboardItem API
- **Capture history** — Last 10 captures stored locally with thumbnails, type (visible/full), and timestamp
- **Preview pane** — Shows the most recent capture immediately after it's taken
- **Clear history** — Remove all stored captures with one click
