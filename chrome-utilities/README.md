# Chrome Utilities Monorepo

A portfolio of seven production-quality Chrome extensions, sharing a common design system and tooling infrastructure.

## Extensions

| Extension | Description | Accent |
|-----------|-------------|--------|
| **ResponsiveCheck** | Test websites at different screen sizes | Blue #3B82F6 |
| **FontPeek** | Inspect typography on any webpage | Purple #8B5CF6 |
| **SnapMark** | Screenshot capture with annotation | Coral #F97316 |
| **ClipVault** | Private local clipboard manager | Teal #14B8A6 |
| **ConvertNow** | Universal unit converter | Green #22C55E |
| **PixelRuler** | Measure elements on any webpage | Orange #F59E0B |
| **PageCapture** | Full-page screenshot capture | Indigo #6366F1 |

## Quick Start

```bash
# Install all dependencies
pnpm install

# Development
pnpm dev:responsive    # ResponsiveCheck
pnpm dev:fontpeek      # FontPeek
pnpm dev:snapmark      # SnapMark
pnpm dev:clipvault     # ClipVault
pnpm dev:convertnow    # ConvertNow
pnpm dev:pixelruler    # PixelRuler
pnpm dev:pagecapture   # PageCapture

# Build all
pnpm build:all

# Test all
pnpm test:all

# Package all as ZIPs
pnpm package:all
```

## Project Structure

```
chrome-utilities/
├── apps/
│   ├── responsive-check/   # ResponsiveCheck
│   ├── font-peek/          # FontPeek
│   ├── snap-mark/          # SnapMark
│   ├── clip-vault/         # ClipVault
│   ├── convert-now/        # ConvertNow
│   ├── pixel-ruler/        # PixelRuler
│   └── page-capture/       # PageCapture
│
├── packages/
│   ├── ui/                 # Shared React components
│   ├── shared-types/       # TypeScript types
│   ├── storage/            # Storage utilities
│   ├── utilities/          # Helper functions
│   ├── design-tokens/      # CSS variables & tokens
│   └── testing/            # Test utilities & mocks
│
└── docs/                   # Documentation
```

## Tech Stack

- **Framework**: WXT (Chrome Extension framework)
- **UI**: React 18 + TypeScript
- **Styling**: Tailwind CSS
- **Build**: Vite (via WXT)
- **Package Manager**: pnpm workspaces
- **Testing**: Vitest + Playwright
- **Manifest**: Chrome MV3

## Design Principles

- **Local-first**: All data stored locally, no external servers
- **Privacy-focused**: No automatic data collection
- **Minimal permissions**: Each extension requests only what it needs
- **MV3 compliant**: Uses service workers, not persistent backgrounds
- **Accessible**: WCAG-compliant focus indicators and ARIA labels

## Loading an Extension in Chrome

1. Build the extension: `pnpm build:responsive` (or the relevant app)
2. Open Chrome and go to `chrome://extensions`
3. Enable "Developer mode" (top right toggle)
4. Click "Load unpacked"
5. Select the `apps/<extension-name>/.output/chrome-mv3` folder

## Privacy Policy

All extensions store data exclusively in your browser using Chrome's local storage APIs. No data is transmitted to external servers. See individual extension `PRIVACY.md` files for details.
