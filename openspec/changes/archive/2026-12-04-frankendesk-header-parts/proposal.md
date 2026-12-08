---
kind: code
---

## Why

compdiff now measures the header part by part (design-system#1294). On the La Frankendesk demo
(ConductionNL/frankendesk, Image run 46636861603, board frankendesk-Header) it flags: the app name 18px
bold (board 17px semibold), the organisation 13px in #5d5d70 (board 12px #75758a), the bell with 22px
corners and a violet icon (board 4px, #303040), the app grid icon #5e5cd0 (board #4844ad), the user name
bold (board 500) and the avatar initials 700 in #36347d (board 600 #4844ad).

## What changes

- **`css/token-overrides/frankendesk.css`**: a header section restating those values through the set's
  workplace tokens.
- A vitest pins the rules.

Generic: nothing changes in shared CSS. Only the `frankendesk` set loads this override.
