# PixelRuler — Testing

## Run tests
```bash
cd apps/pixel-ruler
pnpm test
# No unit tests yet — exits with code 0 (passWithNoTests: true)
```

## Manual testing checklist
- [ ] "Measure Element" button activates element mode and closes the popup
- [ ] Hovering elements shows a floating info box with correct width/height/margin/padding
- [ ] Values match Chrome DevTools computed styles
- [ ] DPR is correctly detected and reported
- [ ] "Measure Distance" activates distance mode
- [ ] First click places point A; second click draws ruler line to point B
- [ ] Distance label is correct (use DevTools element positions to verify)
- [ ] Escape key exits either mode and removes the overlay
- [ ] Overlay does not interfere with page scrolling or interactions
- [ ] Extension works on pages with complex CSS (Bootstrap, Tailwind, etc.)
