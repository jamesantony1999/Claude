# SnapMark — Permissions

## `activeTab`
Required to run the region-selection overlay script on the current tab when the user clicks "Select Region". Grants access only to the tab the user is currently viewing.

## `scripting`
Required to inject the region-selection overlay into the active tab via `chrome.scripting.executeScript`. The overlay captures mouse drag coordinates only — no page content is read.

## `storage`
Saves capture history (up to 10 entries) as base64 data URLs in `chrome.storage.local`. Data never leaves the device.

## `downloads`
Required to trigger the browser's native download dialog when saving a PNG or JPG file via `chrome.downloads.download`.

## `clipboardWrite`
Required to copy the annotated screenshot image to the clipboard via the ClipboardItem API. Only writes to the clipboard — never reads from it.
