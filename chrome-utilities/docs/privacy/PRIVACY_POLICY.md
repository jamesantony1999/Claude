# Privacy Policy

**Effective Date:** 2024-01-01  
**Applies to:** All Chrome Utilities extensions (ResponsiveCheck, FontPeek, SnapMark, ClipVault, ConvertNow, PixelRuler, PageCapture)

## Summary

All Chrome Utilities extensions are **local-first** tools. Your data never leaves your browser.

## Data Collection

**We do not collect any user data.**

Specifically:
- No browsing history is recorded or transmitted
- No webpage content is sent to external servers
- No screenshots are uploaded anywhere
- No text snippets are shared externally
- No analytics or telemetry is collected
- No crash reports are sent
- No personal information is stored

## Local Storage

Extensions may store the following **locally in your browser only**:

| Extension | What is stored locally |
|-----------|----------------------|
| ResponsiveCheck | Custom viewport presets, last used dimensions |
| FontPeek | Recently inspected font styles |
| SnapMark | Screenshot history (in browser storage) |
| ClipVault | Your saved text snippets and categories |
| ConvertNow | Conversion history, last used units |
| PixelRuler | None |
| PageCapture | Screenshot history, filename preferences |

This data is stored using Chrome's `chrome.storage.local` API or IndexedDB. It is:
- Private to your browser profile
- Not synced across devices (unless Chrome sync is enabled by you separately)
- Cleared when you uninstall the extension
- Accessible only to these extensions

## Permissions Explanation

Each extension requests only the permissions it requires:

- **activeTab**: Allows the extension to interact with the currently active tab only when you click the extension button. No background access.
- **scripting**: Allows injecting inspection code into the active tab when you trigger an action.
- **storage**: Allows saving your preferences and history locally.
- **tabs**: Allows reading the current tab URL to open it in a preview window.
- **windows**: Allows opening a new window for viewport testing.
- **downloads**: Allows saving screenshot files to your computer.
- **clipboardWrite**: Allows copying results to your clipboard.

## Third-Party Services

None. These extensions make no network requests to external services except:
- **ConvertNow** (optional currency feature): If enabled, may contact a currency API you configure. The rate source, last updated time, and API are clearly displayed. This feature is opt-in.

## Children's Privacy

These extensions do not knowingly collect any information from children under 13.

## Changes

Any changes to this policy will be noted in the extension's CHANGELOG.md.

## Contact

This is an open-source project. If you have privacy concerns, please file an issue in the project repository.
