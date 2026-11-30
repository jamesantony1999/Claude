# PageCapture — Permissions

## `activeTab`
Required to call `chrome.tabs.captureVisibleTab` on the currently active tab. This is the core capture API — it only works on the tab the user has explicitly activated the extension on.

## `scripting`
Required to inject scripts into the active tab during full-page capture. The injected functions: (1) read `document.documentElement.scrollHeight`, `window.innerHeight`, and `window.devicePixelRatio` to determine how many scroll steps are needed; (2) call `window.scrollTo(y)` to position the viewport for each capture step. No page content is read.

## `storage`
Saves capture history (up to 10 entries as base64 data URLs) in `chrome.storage.local`. Data never leaves the device.

## `downloads`
Not used in the current implementation — downloads are triggered via a client-side `<a download>` click on a data URL. Listed in the manifest as a potential future improvement for download naming control.

## `tabs`
Required to query `chrome.tabs.query({ active: true, currentWindow: true })` to get the active tab's ID before injecting scripts during full-page capture.
