# Chrome Web Store Listings

One folder per extension. Each contains:

| File | Contents |
|------|----------|
| `icon-128.svg` | 128×128 SVG logo — convert to PNG before uploading to the Chrome Web Store |
| `listing.md` | Extension name · category · short description (≤132 chars) · full description |

## Extensions

| Folder | Name | Category |
|--------|------|----------|
| `snapmark/` | SnapMark | Productivity |
| `fontpeek/` | FontPeek | Developer Tools |
| `responsivecheck/` | ResponsiveCheck | Developer Tools |
| `clipvault/` | ClipVault | Productivity |
| `convertnow/` | ConvertNow | Productivity |
| `pixelruler/` | PixelRuler | Developer Tools |
| `pagecapture/` | PageCapture | Productivity |
| `businesscalc/` | BusinessCalc | Productivity |
| `wordcounter-pro/` | WordCounter Pro | Productivity |
| `timezone-buddy/` | TimeZone Buddy | Productivity |
| `focusguard/` | FocusGuard | Productivity |
| `bookmarkbox/` | BookmarkBox | Productivity |
| `metapeek/` | MetaPeek | Developer Tools |
| `tabsaver/` | TabSaver | Productivity |
| `imageinspect/` | ImageInspect | Developer Tools |

## Converting SVG icons to PNG

The Chrome Web Store requires PNG icons at 128×128. Quick conversion:

```bash
# Using Inkscape (Linux/Mac)
for dir in */; do
  inkscape --export-type=png --export-width=128 --export-height=128 \
    "${dir}icon-128.svg" -o "${dir}icon-128.png"
done

# Using ImageMagick
for dir in */; do
  convert -background none -resize 128x128 "${dir}icon-128.svg" "${dir}icon-128.png"
done
```

## Chrome Web Store upload checklist

For each extension:
- [ ] Icon: 128×128 PNG (from `icon-128.svg`)
- [ ] Name: from `listing.md` → Extension Name
- [ ] Short description: from `listing.md` → Short Description (≤132 chars)
- [ ] Detailed description: from `listing.md` → Full Description (paste as plain text)
- [ ] Category: from `listing.md` → Category
- [ ] At least 1 screenshot (1280×800 or 640×400)
- [ ] Privacy policy URL (required for extensions using `storage`)
