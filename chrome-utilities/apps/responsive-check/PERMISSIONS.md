# ResponsiveCheck — Permissions

## `storage`
Saves custom user-defined presets and last-used dimensions in `chrome.storage.local`. Data never leaves the device.

## `windows`
Required to create new browser popup windows (`chrome.windows.create`) at specified dimensions, and to resize existing windows (`chrome.windows.update`).

## `tabs`
Required to query the active tab so the new preview window can open the same URL the user is currently viewing.
