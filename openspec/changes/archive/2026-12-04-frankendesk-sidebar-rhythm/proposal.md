---
kind: code
---

## Why

Board frankendesk/Sidebar (design-system main 7783270, screens-src/frankendesk/Sidebar.dc.html) draws the
navigation with rows 2px apart, a group caption 22px under the group above it, and the seam above the foot
(Help, Settings) as a 2px dashed line in the violet at 35%, 12px clear above and under it and 10px in from
the rows' sides. The set drew 1px between rows and 18px above a caption (the light workplace layout), and
the seam full width at 45% with 8px around it.

## What changes

- **`css/token-overrides/frankendesk.css`**: rows 2px apart, captions 22px (a caption that opens the list
  keeps 0), the foot seam as a `::before` with margin 12px 10px in a new `--frankendesk-workplace-nav-seam`
  (light rgba(72, 68, 173, 0.35); both dark scopes keep the dark seam value).
- A vitest pins the rules.

Generic: nothing changes in shared CSS or nextcloud-vue. Only the `frankendesk` set loads this override, so
kvk, zuiddrecht and every other set are unchanged.
