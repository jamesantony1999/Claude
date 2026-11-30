# PageCapture — Privacy Policy

## What is stored locally
- Up to 10 recent captures stored as base64 PNG data URLs in `chrome.storage.local`
- Custom filename prefix preference
- Captures are stored on the user's device only and are never uploaded

## What is never collected
- Screenshots are **never uploaded to any server**
- The injected scroll script reads only `scrollHeight`, `innerHeight`, and `devicePixelRatio` — no page text, HTML, or user data
- No browsing history or URLs associated with captures
- No personal identifiers
- No analytics or telemetry

## Full-page capture behavior
During full-page capture, the extension scrolls the page programmatically to take successive screenshots. The page will scroll and return to the top after capture. Some pages with sticky elements, lazy-loaded images, or scroll-triggered animations may not render perfectly — this is an inherent limitation of the scroll-and-stitch technique.

## Security model
All data stays in `chrome.storage.local`. The user can clear all history from within the extension at any time.
