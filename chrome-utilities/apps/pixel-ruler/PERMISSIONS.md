# PixelRuler — Permissions

## `activeTab`
Required to run measurement scripts on the currently active tab when the user activates a mode. Grants access only to the tab the user is currently viewing, only while the extension popup is open or the user just interacted with it.

## `scripting`
Required to inject the ruler overlay into the active tab via `chrome.scripting.executeScript`. The script adds a transparent overlay div that listens for mouse events and reads `getBoundingClientRect()` / `getComputedStyle()` on hovered elements. It does not read page text or any user data.

## `storage`
Saves the last-used measurement mode preference in `chrome.storage.local`.
