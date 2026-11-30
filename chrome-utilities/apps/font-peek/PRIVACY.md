# FontPeek — Privacy Policy

## What is stored locally
- Up to 20 recent font inspections (CSS property values, element tag name, timestamp)
- No page URL is stored with inspection records

## What is never collected
- No page text, images, or HTML content
- No browsing history or URLs
- No personal identifiers
- No analytics or telemetry
- No data is ever sent to any external server

## Script injection scope
The injected inspection script reads only `window.getComputedStyle()` values on hovered elements. It does not read page text, form values, passwords, or any user data. The script is removed when the user stops inspection or closes the tab.

## Security model
`activeTab` permission is used instead of broad host permissions so the extension only has access to the tab the user explicitly activates it on. All storage is local only.
