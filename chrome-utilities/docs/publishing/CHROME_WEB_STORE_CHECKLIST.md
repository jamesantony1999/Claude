# Chrome Web Store Publishing Checklist

Complete this checklist for each extension before submission.

## Per-Extension Assets Required

### Store Listing Assets

- [ ] Extension name (max 45 chars)
- [ ] Short description (max 132 chars)
- [ ] Detailed description
- [ ] Extension icon: 128×128 PNG
- [ ] Small tile: 440×280 PNG
- [ ] Screenshots (1-5): 1280×800 or 640×400 PNG/JPG
- [ ] Optional: Promotional tile 920×680 PNG

### Category & Metadata

- [ ] Category selected (Developer Tools / Productivity)
- [ ] Language: English
- [ ] Primary language set
- [ ] Privacy policy URL provided

## Technical Requirements

### Manifest V3 Checklist

- [ ] `"manifest_version": 3`
- [ ] No `background.persistent` (use service worker)
- [ ] No remote code execution
- [ ] No `eval()` usage
- [ ] All permissions justified in listing

### Permissions Review

For each permission requested, document the justification:

**ResponsiveCheck**
- `storage`: Save custom presets
- `windows`: Open preview windows
- `tabs`: Get current tab URL

**FontPeek**
- `activeTab`: Inspect active page elements
- `scripting`: Inject inspection overlay
- `storage`: Save font history

**SnapMark**
- `activeTab`: Capture tab screenshot
- `scripting`: Region selection overlay
- `storage`: Save screenshot history
- `downloads`: Export screenshots
- `clipboardWrite`: Copy to clipboard

**ClipVault**
- `storage`: Store snippets
- `contextMenus`: Right-click save text
- `clipboardWrite`: Copy snippet to clipboard

**ConvertNow**
- `storage`: Save conversion history

**PixelRuler**
- `activeTab`: Measure page elements
- `scripting`: Inject measurement overlay
- `storage`: Save settings

**PageCapture**
- `activeTab`: Capture tab screenshots
- `scripting`: Get page dimensions, scroll
- `storage`: Save capture history
- `downloads`: Export screenshots
- `tabs`: Capture visible tab

### Code Quality

- [ ] No `eval()` or `new Function()`
- [ ] No remote script loading
- [ ] No inline event handlers in HTML
- [ ] `Content-Security-Policy` header appropriate
- [ ] No unused permissions
- [ ] TypeScript compiles without errors
- [ ] No console errors in production build

## Build Verification

- [ ] `pnpm build:<name>` completes without errors
- [ ] `.output/chrome-mv3/manifest.json` present and valid
- [ ] Extension loads in Chrome developer mode
- [ ] Popup opens without errors
- [ ] All core features work
- [ ] No unexpected network requests
- [ ] Test on Chrome stable channel

## Store Submission

1. Go to https://chrome.google.com/webstore/devconsole
2. Click "Add new item"
3. Upload the ZIP from `dist/<name>.zip`
4. Fill in store listing details
5. Set privacy practices
6. Submit for review

## Review Timeline

- New extensions: 1-7 business days
- Updates: Usually faster (1-3 days)
- If rejected: Review the rejection reason and address it

## Post-Publication

- [ ] Verify extension works after publish
- [ ] Monitor for user reviews
- [ ] Check for Chrome platform deprecation notices
- [ ] Keep permissions minimal as features evolve
