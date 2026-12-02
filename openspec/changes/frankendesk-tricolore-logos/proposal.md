---
kind: code
---

## Why

Lane LFX drew the v2 "tricolore" logos (design-system main `screens-src/frankendesk/logos/`): the stitched frames
square in bleu France and rouge Marianne with gold bolts, the wordmark in Public Sans outlines. thematiq still
ships the v1 violet logos, and the emblem in the header has no dark variant: on the dark bar its bleu frame vanishes.

## What changes

- `img/logos/frankendesk.svg` = `logo.svg` (wordmark, sign-in and gallery), `frankendesk-dark.svg` = `logo-wit.svg`,
  `frankendesk-emblem.svg` = `emblem.svg` (the header), `frankendesk-emblem-grey.svg` = `emblem-grijs.svg`
  (watermark), new `frankendesk-emblem-white.svg` = `emblem-wit.svg` for the dark bar. In the two dark files the
  inner frame's `#1e1e1e` cut-out is drawn as a mask, so the mark reads on any dark ground.
- `css/token-overrides/frankendesk.css`: both header brand rules draw `--frankendesk-workplace-emblem` (set only in
  the dark scopes, to the white emblem) before `--nldesign-emblem-url`; the emblem is 34 by 30px (136:120).
- ICONS.md, README and the icons page count 64 logos; tests follow the v2 inks.

Generic: only frankendesk files. Other sets unchanged.
