# SnapMark — Privacy Policy

## What is stored locally
- Up to 10 recent captures stored as base64 PNG data URLs in `chrome.storage.local`
- Captures are stored on the user's device only and are never uploaded

## What is never collected
- Screenshots are **never uploaded to any server**
- No page text, HTML structure, or metadata is captured — only the visual pixel content of the viewport or selected region
- No browsing history or URLs associated with captures
- No personal identifiers
- No analytics or telemetry

## Screenshot content
Screenshots capture the visual appearance of the webpage at the moment of capture. The user is responsible for ensuring they have the right to capture and share any content they screenshot. SnapMark does not access, process, or transmit screenshot data to any party.

## Security model
All captures stay in `chrome.storage.local`. The `activeTab` and `scripting` permissions are used only for the region-selection overlay — they do not grant access to page content or browsing history.
