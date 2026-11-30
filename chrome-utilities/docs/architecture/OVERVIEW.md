# Architecture Overview

## Monorepo Structure

This project uses pnpm workspaces to manage seven independent Chrome extensions that share common infrastructure.

### Shared Packages

| Package | Purpose |
|---------|---------|
| `@chrome-utils/ui` | Reusable React components (Button, Input, Modal, etc.) |
| `@chrome-utils/shared-types` | TypeScript interfaces and types |
| `@chrome-utils/storage` | IndexedDB and Chrome Storage abstractions |
| `@chrome-utils/utilities` | Pure utility functions (format, copy, DOM) |
| `@chrome-utils/design-tokens` | CSS variables, color tokens, spacing |
| `@chrome-utils/testing` | Chrome API mocks and test helpers |

### Extension Architecture

Each extension follows this structure:

```
apps/<extension>/
├── entrypoints/
│   ├── popup/
│   │   ├── index.html      # Popup HTML entry
│   │   └── main.tsx        # React root
│   ├── background.ts       # Service worker (if needed)
│   └── content.ts          # Content script (if needed)
├── src/
│   ├── App.tsx             # Main popup component
│   ├── index.css           # Extension-specific styles
│   └── *.ts                # Feature-specific modules
├── wxt.config.ts           # WXT configuration + manifest
├── tsconfig.json           # TypeScript config
└── package.json            # Extension dependencies
```

### Build Pipeline

WXT wraps Vite to produce Chrome MV3-compatible extensions:

1. TypeScript/TSX compiled via esbuild
2. CSS processed through PostCSS + Tailwind
3. Assets bundled and hashed
4. Manifest generated from `wxt.config.ts`
5. Output in `.output/chrome-mv3/`

### Content Script Strategy

Extensions requiring page interaction (FontPeek, PixelRuler, SnapMark) inject scripts into the active tab using:

```typescript
chrome.scripting.executeScript({
  target: { tabId },
  func: myFunction,  // Runs in page context
})
```

This avoids persistent content scripts and uses `activeTab` permission, which only grants access when the user explicitly activates the extension.

### Storage Strategy

| Data Type | Storage Method |
|-----------|---------------|
| Settings & preferences | `chrome.storage.local` |
| Small collections (<100 items) | `chrome.storage.local` |
| Large collections, images | IndexedDB via `@chrome-utils/storage` |

### Permissions Philosophy

Each extension requests only the permissions it needs:

- `activeTab` + `scripting`: For injecting page inspection code
- `storage`: For persisting user data locally
- `tabs`: For accessing current tab URL/info
- `windows`: For opening preview windows
- `downloads`: For saving files
- `clipboardWrite`: For copying results

No extension uses `<all_urls>` host permissions or `debugger` permission.
