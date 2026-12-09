---
kind: code
---

## Why

The local La Frankendesk measurement reports/frankendesk/20261201-1841 measured the header's logo 18px from the
window's edge and the label and app name at 183px, where board Header (design-system main 7783270) has 24px and
189px: the board pads the bar `0 20px 0 24px`, the workplace header pads 14px.

## What changes

- **`css/token-overrides/frankendesk.css`**: the bar pads 20px at its start above 512px (the logo lands 24px in);
  a phone keeps the workplace header's 8px.
- A vitest pins the rule.

Generic: only the `frankendesk` set loads this override; kvk, zuiddrecht and every other set are unchanged.
