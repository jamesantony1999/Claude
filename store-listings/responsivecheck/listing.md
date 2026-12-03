# ResponsiveCheck — Chrome Web Store Listing

## Extension Name
ResponsiveCheck

## Category
Developer Tools

## Short Description (132 chars max)
Test real mobile & tablet layouts with true device emulation — touch events, user-agent, viewport, and pixel density.

## Full Description

**ResponsiveCheck** goes beyond viewport resizing. It applies full Chrome DevTools device emulation to the **real live tab** you're testing on.

### What you can do

📱 **True device emulation (powered by Chrome DevTools Protocol)**
- Sets the **exact viewport size** for every preset (iPhone, iPad, Pixel, Galaxy, MacBook, desktop, and more)
- Overrides the **device pixel ratio** so images and media queries behave at the right density
- Injects the **real mobile User-Agent** string — the server responds as it would to an actual device
- Enables **touch event emulation** so hover states collapse and touch handlers fire correctly

🖥️ **Viewport preview mode (fallback)**
- Resize the visible area without touching the User-Agent or DPI — useful for quick layout checks without a full emulation pass

🔧 **Built-in presets**
- 15+ presets covering the most common mobile, tablet, and desktop breakpoints
- Each preset clearly labeled as mobile, tablet, or desktop with its dimensions

### How it differs from Chrome's built-in DevTools
ResponsiveCheck lets you stay on the page and switch devices with a single click — no opening DevTools, no resizing panels. Perfect for rapid cross-device layout checks during development.

### ⚠️ Debugger permission disclosure
Real device emulation uses Chrome's **debugger** API, which attaches to the tab and shows the browser's standard "is being debugged" notification bar. This is a browser security requirement, not a limitation of this extension. ResponsiveCheck will explain this clearly and ask your permission before attaching.

### Privacy
No page content, no browsing data, no analytics. Everything runs locally on your machine.

### Permissions used
- `debugger` — attach to a tab to apply real device emulation via Chrome DevTools Protocol
- `storage` — remember your preferred device preset
- `tabs` / `windows` — identify and manage the tab being emulated

---
*Real device emulation, one click. No DevTools required.*
