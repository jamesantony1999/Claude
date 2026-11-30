# ClipVault — Architecture

## Stack
- **React 18** + **TypeScript** — popup UI
- **WXT** — Chrome MV3 build
- **Tailwind CSS** — utility styling
- **chrome.storage.local** — all clip persistence
- **chrome.contextMenus** — right-click menu integration

## Key files
- `src/types.ts` — `Clip` interface and `Category` union type
- `src/App.tsx` — Full CRUD UI: list, search, filter, add/edit form, import/export

## Data flow
```
Popup open → loadClips() → chrome.storage.local.get → React state
User adds clip → setClips() → chrome.storage.local.set
User right-clicks page text → context menu "Save to ClipVault"
  → background service worker creates clip → chrome.storage.local.set
User clicks clip → navigator.clipboard.writeText(clip.content)
```

## State management
Single `useState` array for all clips. Writes are synchronous with the React state update — storage and state stay in sync after every mutation.

## Component highlights
- `ConfirmDialog` from `@chrome-utils/ui` — prevents accidental deletion
- `EmptyState` from `@chrome-utils/ui` — shown when list or search returns no results
