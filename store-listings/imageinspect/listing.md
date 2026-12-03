# ImageInspect — Chrome Web Store Listing

## Extension Name
ImageInspect

## Category
Developer Tools

## Short Description (132 chars max)
Click any image on a page to inspect its file size, dimensions, format, alt text, src URL, and CSS display size.

## Full Description

**ImageInspect** turns any image on a webpage into an instant data sheet — intrinsic size, display size, format, file size, alt text, and source URL — no DevTools needed.

### What you can inspect

🖼️ **Per-image details**
- **Intrinsic dimensions** — the actual pixel size of the image file
- **Display dimensions** — the rendered size on screen (accounting for CSS scaling)
- **File format** — JPEG, PNG, WebP, GIF, SVG, AVIF
- **Estimated file size** — from the browser's cache when available
- **Alt text** — the full `alt` attribute value (or flagged as missing)
- **Source URL** — the full resolved URL with one-click copy
- **srcset** — all responsive image candidates if present

📐 **Display vs. intrinsic comparison**
- See immediately if an image is being scaled up (blurry risk) or over-served (bandwidth waste)
- Scale ratio shown clearly: "displayed at 2× natural size" or "served at 3× display size"

🔍 **Page image summary**
- Switch to the Summary view to see all images on the page at once
- Filter by: missing alt text, oversized images, images without srcset

🔗 **Quick actions**
- Copy the image URL
- Open the image in a new tab
- Download the image directly

### Why ImageInspect?
Finding image details in DevTools requires opening the Network panel, finding the request, and cross-referencing the Elements panel. ImageInspect gives you everything about an image in two clicks.

### Privacy
ImageInspect reads only image attributes on pages you actively inspect. It does not store browsing data or transmit anything.

### Permissions used
- `activeTab` — activate the image inspector on the current page
- `scripting` — read image attributes and dimensions from the page
- `storage` — remember your preferred view mode

---
*Every image detail, instantly. No DevTools needed. No account.*
