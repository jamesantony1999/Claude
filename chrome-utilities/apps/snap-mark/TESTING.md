# SnapMark — Testing

## Run tests
```bash
cd apps/snap-mark
pnpm test
# No unit tests yet — exits with code 0 (passWithNoTests: true)
```

## Manual testing checklist
- [ ] "Capture Visible" captures the visible viewport and opens the annotation editor
- [ ] "Select Region" shows the draggable overlay on the page
- [ ] Dragging a region captures only that area
- [ ] All annotation tools (arrow, rect, circle, line, pen, highlight, blur) draw correctly
- [ ] Color picker changes annotation color
- [ ] Stroke width control affects line thickness
- [ ] Undo button steps back one annotation at a time
- [ ] "Download PNG" saves a valid PNG file
- [ ] "Download JPG" saves a valid JPEG file
- [ ] "Copy" writes the image to the clipboard (paste in an image editor to verify)
- [ ] Captures appear in the history list after saving
- [ ] Capture history persists after closing and reopening the popup
- [ ] Extension fails gracefully on chrome:// or other restricted pages
