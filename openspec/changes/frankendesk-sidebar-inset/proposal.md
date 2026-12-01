---
kind: code
---

## Why

The first local measurement of La Frankendesk (reports/frankendesk/20261201-1841, Sidebar 21 high) shows the
foot seam of frankendesk-sidebar-rhythm drawn directly under the create button instead of above the foot (Help,
Settings): NcAppNavigation renders the top region (`.app-navigation__body`), then the main list, then the footer
slot, and the rule hung the seam on the block after the top region. It also measured the rows and the create
button 8px and 0px in from the panel where board Sidebar (design-system main 7783270) has 14px, and the caption
words 8px in where the board has 24px.

## What changes

- **`css/token-overrides/frankendesk.css`**: the seam hangs on the first block after `.app-navigation__list`; the
  create button's wrapper pads 20px 14px 14px; the main and foot lists pad 14px inline with no list gap (rows keep
  their own 2px); the foot list starts with the seam's 12px; a caption's words start 10px into the row column.
- A vitest pins the rules.

Generic: nothing changes in shared CSS or nextcloud-vue. Only the `frankendesk` set loads this override, so kvk,
zuiddrecht and every other set are unchanged.
