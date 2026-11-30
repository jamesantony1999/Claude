# ClipVault — Permissions

## `storage`
Saves all clip data to `chrome.storage.local`. Clips are stored only on the user's device and are never synced or transmitted externally.

## `contextMenus`
Adds a "Save to ClipVault" option to the browser's right-click context menu, allowing users to save selected text from any webpage without opening the popup.

## `clipboardWrite`
Required to programmatically copy clip content to the clipboard when the user clicks a clip. Only writes to the clipboard — never reads from it. ClipVault does **not** silently monitor the OS clipboard.

## Permissions NOT requested
- No `clipboardRead` — the extension never reads the system clipboard automatically
- No `activeTab` or `scripting` — the extension does not inject scripts into pages
- No `tabs` — the extension does not access browsing history or tab URLs
