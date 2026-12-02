---
kind: code
---

## Why

The v2 record (design-system `screens-src/frankendesk/tokens/frankendesk-v2.css`) draws focus as ONE 2px ring in
`#0a76f6` with a 2px gap in both schemes, the apps menu's icon blocks on the soft blue `#e3e3fd` and the table head 12px bold on a 1px `#3a3a3a` line. The workplace
layer still drew v1's La Suite ring (1px gap, 3px ring in the link colour) and the icon blocks on the active tint.

## What changes

`css/token-overrides/frankendesk.css` only: the `:focus-visible` ring is `0 0 0 2px` card, `0 0 0 4px`
`--nldesign-focus-ring-color` (`#0a76f6` in both schemes); the apps menu icon block reads
`--frankendesk-workplace-soft`; the data table head is 12px 700 on a 1px dark line (`#3a3a3a`, dark `#cecece`).
Other sets unchanged.
