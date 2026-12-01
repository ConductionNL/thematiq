---
kind: code
---

## Why

compdiff now measures the app navigation part by part (design-system#1294). On the La Frankendesk demo
(ConductionNL/frankendesk, Image run 46636861603, board frankendesk-Sidebar) every entry is flagged: 34px
high (board 40), label 54px in (board 42), 14px (board 15), the label and icon in Nextcloud's text colour
#25252f (board #303040); the group captions are 600 in #595959 (board 500 in #75758a).

## What changes

- **`css/token-overrides/frankendesk.css`**: navigation entries 40px, 10px padding, a 20px icon 12px from
  the label, 15px regular (current semibold), label and icon in `--frankendesk-workplace-text`; captions
  12px 500 uppercase tracked 0.04em in a new `--frankendesk-workplace-subtle` (#75758a light, #a9a9bd dark).
- A vitest pins the rules.

Generic: nothing changes in shared CSS or nextcloud-vue. Only the `frankendesk` set loads this override.
