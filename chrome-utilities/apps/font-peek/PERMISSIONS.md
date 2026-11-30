# FontPeek — Permissions

## `activeTab`
Required to run scripts on the currently active tab when the user clicks the extension icon. Grants access only to the tab the user is viewing at that moment; does not grant persistent background access to any tab.

## `scripting`
Required to inject the hover-inspection script into the active tab via `chrome.scripting.executeScript`. The script reads computed CSS styles of hovered elements and sends them back to the popup. No page content or text is read.

## `storage`
Saves inspection history (up to 20 records) in `chrome.storage.local`. Data never leaves the device.
