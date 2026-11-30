# PixelRuler — Privacy Policy

## What is stored locally
- Last-used mode preference (element or distance) in `chrome.storage.local`

## What is never collected
- No page content, HTML, images, or text
- The injected script reads only element geometry (`getBoundingClientRect`, `getComputedStyle` box model properties) — it does not read text nodes, attribute values, or form data
- No browsing history or URLs
- No personal identifiers
- No analytics or telemetry
- No data is ever sent to any external server

## Script injection scope
The measurement script creates a transparent overlay and reads element layout data only. It is removed automatically when the user presses Escape or the tab is closed.

## Security model
`activeTab` is used instead of broad host permissions. The injected script cannot read page text or exfiltrate any content.
