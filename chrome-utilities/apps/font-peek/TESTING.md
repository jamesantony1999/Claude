# FontPeek — Testing

## Run tests
```bash
cd apps/font-peek
pnpm test
# No unit tests yet — exits with code 0 (passWithNoTests: true)
```

## Manual testing checklist
- [ ] "Start Inspecting" button activates hover mode on the current tab
- [ ] Hovering elements shows a highlight and updates font info in popup
- [ ] All 12 CSS properties display correct values
- [ ] Copy button for each property writes the value to clipboard
- [ ] "Stop" button removes the overlay and event listeners
- [ ] Escape key also stops inspection
- [ ] History tab shows last 20 inspections
- [ ] "Export JSON" downloads a valid JSON file
- [ ] Extension does not break page scrolling or interactions
- [ ] Works on pages with iframes (outer frame only, expected limitation)
