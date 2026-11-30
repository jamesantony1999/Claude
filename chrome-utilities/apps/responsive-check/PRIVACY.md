# ResponsiveCheck — Privacy Policy

## What is stored locally
- Custom saved presets (name, width, height) in `chrome.storage.local`
- Last-used width and height values

## What is never collected
- No page content, HTML, or screenshots
- No browsing history (the `tabs` permission is used only to get the active tab's URL to open in the preview window)
- No personal identifiers
- No analytics or telemetry
- No data is ever sent to any external server

## Security model
All data is stored in `chrome.storage.local` on the user's device. The `tabs` permission is used only to read the active tab URL at the moment the user clicks "Open Preview Window" — it does not grant access to tab history or other tabs.
