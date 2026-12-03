# FontPeek — Chrome Web Store Listing

## Extension Name
FontPeek

## Category
Developer Tools

## Short Description (132 chars max)
Hover or click any element to instantly reveal its real computed font — family, size, weight, line height, and more.

## Full Description

**FontPeek** is the fastest way to identify fonts on any webpage — just move your mouse.

### What you can do

🔍 **Live font inspection on hover**
- Move your cursor over any text and FontPeek immediately shows the **real computed style** — resolved from every stylesheet on the page, including overrides, variables, and inherited values
- See: font family (actual loaded name), size, weight, style, line height, letter spacing, color

🖱️ **Click to pin**
- Click any element to lock the panel on that element's details
- Copy any value to clipboard with one click
- Full CSS snippet ready to paste

🌐 **Works everywhere**
- Pierces through **shadow DOM** boundaries — works on web components and custom elements
- Covers **iframes** on the same origin
- Uses `getComputedStyle` — the same API browsers use to paint the screen, so the values are always accurate

### Why FontPeek?

No guessing, no extension that shows you placeholder data. FontPeek reads the browser's own computed styles — if the browser renders it, FontPeek shows you exactly what was used.

### Privacy
FontPeek never reads page content, never sends data anywhere. It runs entirely locally using standard browser APIs.

### Permissions used
- `activeTab` — inspect the page you're on when you activate the extension
- `scripting` — inject the hover listener that reads computed styles
- `storage` — save your preferences

---
*Font inspection, done right. Local only, no account needed.*
