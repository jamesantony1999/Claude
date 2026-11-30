# ClipVault — Testing

## Run tests
```bash
cd apps/clip-vault
pnpm test
# No unit tests yet — exits with code 0 (passWithNoTests: true)
```

## Manual testing checklist
- [ ] Popup opens with empty state when no clips exist
- [ ] Add form saves a new clip and it appears in the list
- [ ] Edit opens the form pre-filled with existing clip data
- [ ] Delete shows confirmation dialog before removing the clip
- [ ] Search filters clips by title and content
- [ ] Category filter shows only clips of the selected category
- [ ] Pin moves clip to the top of the list
- [ ] Copy button writes clip content to clipboard
- [ ] Context menu "Save to ClipVault" appears on right-click with text selected
- [ ] Export produces a valid JSON file
- [ ] Import from JSON file restores clips
- [ ] Clips persist after closing and reopening the popup
