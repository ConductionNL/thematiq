---
kind: code
---

## Why

Lane LFX redrew every La Frankendesk board as v2 "tricolore" (design-system main #1307 and on, record in
`screens-src/frankendesk/tokens/frankendesk-v2.css` and its README): La Suite's current look with the French flag
leading. The `frankendesk` set still carries v1 (La Suite violet #4844ad, Cunningham greys, 4px corners, Inter), so
the live demo cannot match the new boards.

## What changes

- **`css/tokens/frankendesk.css`**: the v2 palette. Bleu France `#000091` (hover `#1212ff`, tints `#f5f5fe` /
  `#ececfe`) for primary and link, neutral greys (`#161616` text, `#666666` muted, `#dddddd` hairline, `#3a3a3a` dark
  line, `#eeeeee` hover), the DSFR status colours, the `#0a76f6` focus, every radius `0`, Public Sans. Rouge Marianne
  and the other record colours the workplace layer needs are set tokens (`--frankendesk-accent*`, `-primary-soft`,
  `-chip`, `-field`, `-ground`, `-gold`). The lasuite ramp steps the bundle reads (`--lasuite-color-brand-*`,
  `-gray-*`, `--lasuite-font-family`, `--lasuite-border-radius`) are redirected, so the bridge's
  `!important` Nextcloud mappings derive the tricolore without a rule of their own. The public-portal layer follows
  (square cards, `#161616` footer, `#dddddd` rules).
- **Public Sans** (SIL OFL 1.1, `@fontsource/public-sans` 5.3.0): 400/500/700 woff2 in `css/fonts/`, `@font-face`
  in `css/token-overrides/frankendesk.css` (set-scoped, as kvk's Roboto Medium), notice via
  `scripts/build-fonts.js` NOTICE_ONLY, REUSE annotation.
- **`token-sets.json`**: `theming.primary_color #000091`, `background_color #F6F6F6`, the description with sources.
- **Dark variant** regenerated from the new light file.
- `tests/vitest/frankendeskTokenSet.spec.js`: parity with lasuite now holds for every non-palette token; the palette
  is checked against the v2 record and through the bridge.

Not in this change (next FD2 PRs): the tricolore header band and rail navigation options, the workplace layer
(fields, pills, seam), the hand-tuned dark scheme and the v2 logos.

Generic: only `frankendesk` files change. lasuite, kvk, zuiddrecht and every other set are unchanged.
