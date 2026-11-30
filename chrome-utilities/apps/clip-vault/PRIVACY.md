# ClipVault — Privacy Policy

## What is stored locally
- Clip content (title, text, category, timestamps, pin status) in `chrome.storage.local`
- All data lives on the user's device only

## What is never collected
- ClipVault does **not** silently monitor or read the OS clipboard
- No webpage content is captured automatically — text is only saved when the user explicitly uses the context menu or the Add form
- No browsing history, URLs, or tab data
- No personal identifiers
- No analytics or telemetry
- No data is ever sent to any external server

## Clipboard usage
`clipboardWrite` is used only when the user clicks to copy a clip. The extension never reads clipboard contents (`clipboardRead` is not requested).

## Export / Import
JSON export and import are user-initiated. Exported files are saved locally to the user's device; they are never uploaded anywhere.

## Security model
Clips are stored in `chrome.storage.local`, scoped to this extension. No other extension or website can read them. The user owns their data and can export or delete it at any time.
