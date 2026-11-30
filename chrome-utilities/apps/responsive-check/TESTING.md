# ResponsiveCheck — Testing

## Run tests
```bash
cd apps/responsive-check
pnpm test
# No unit tests yet — exits with code 0 (passWithNoTests: true)
```

## Manual testing checklist
- [ ] All 7 built-in presets display and populate width/height on click
- [ ] Manual width/height inputs accept numeric values
- [ ] Landscape toggle swaps width and height values
- [ ] "Open Preview Window" opens a new popup window at the specified size
- [ ] The preview window loads the same URL that was active when clicked
- [ ] "Resize This Window" changes the current window's dimensions
- [ ] "Save Custom Preset" stores a named preset
- [ ] Custom preset appears in the preset grid after saving
- [ ] Delete removes the custom preset
- [ ] Last-used dimensions persist across popup close/reopen
