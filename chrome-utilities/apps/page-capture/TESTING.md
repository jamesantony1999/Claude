# PageCapture — Testing

## Run tests
```bash
cd apps/page-capture
pnpm test
# No unit tests yet — exits with code 0 (passWithNoTests: true)
```

## Manual testing checklist
- [ ] "Visible Area" captures a PNG of the current viewport
- [ ] Preview pane shows the captured image immediately
- [ ] "Full Page" initiates scroll-and-stitch capture with a progress bar
- [ ] Progress bar increments correctly during full-page capture
- [ ] Page scroll resets to top after full-page capture completes
- [ ] Stitched image covers the full page height (compare to known page dimensions)
- [ ] Download PNG saves a valid PNG file with the custom filename prefix
- [ ] Download JPG saves a valid JPEG file
- [ ] Copy button copies the image to clipboard
- [ ] History tab shows up to 10 past captures with thumbnails
- [ ] "Clear All History" empties the history list
- [ ] Captures and history persist after closing and reopening the popup
- [ ] Extension shows an error gracefully on chrome:// or other restricted pages
- [ ] Very tall pages (>32,000px physical height) are captured up to the limit without crashing
