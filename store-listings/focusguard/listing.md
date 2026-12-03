# FocusGuard — Chrome Web Store Listing

## Extension Name
FocusGuard

## Category
Productivity

## Short Description (132 chars max)
Block distracting sites during focus sessions with a real Pomodoro timer — persistent, accurate, and distraction-proof.

## Full Description

**FocusGuard** combines a durable Pomodoro timer with real website blocking so you can actually focus — not just try to.

### What makes it different

⏱️ **A timer that doesn't disappear**
- FocusGuard runs as a **side panel** — it stays open alongside any page you browse, so you always see your timer
- The timer is backed by an absolute end-timestamp and Chrome alarms — it survives tab switches, refreshes, and browser restarts

🚫 **Real website blocking**
- Uses Chrome's **declarativeNetRequest** API to block sites at the network level during a focus session — not just JavaScript-based hiding
- Blocked sites redirect to FocusGuard's own blocked page instead of loading at all
- The blocked page shows a live countdown to your break and a "Allow for 5 minutes" escape hatch if you genuinely need the site

🍅 **Pomodoro timer**
- Classic 25-min focus / 5-min break cycle, fully configurable
- Session counter tracks your completed sessions for the day
- Desktop notification at the end of each phase
- Daily focus-minutes tracking

📋 **Blocklist management**
- Add any domain to your blocklist from the side panel
- Domains are normalized automatically (strips www, protocol, paths)
- One-click remove any site
- Temporary allow (5 minutes) for blocked sites without ending your session

### Privacy
FocusGuard blocks sites using local rules only. No browsing history is collected or shared. Everything runs locally.

### Permissions used
- `declarativeNetRequest` — real network-level blocking of sites on your blocklist
- `alarms` — accurate timer that survives browser restarts
- `sidePanel` — keep the timer visible while you browse
- `storage` — persist your session state, blocklist, and settings
- `notifications` — alert you when a focus or break period ends

---
*Focus sessions that actually work. Local-only. No account.*
