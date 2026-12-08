---
kind: code
---

## Why

After the v2 "tricolore" tokens (thematiq#2643), the La Frankendesk workplace layer
(`css/token-overrides/frankendesk.css`) still drew v1: violet links, buttons and seams, Cunningham greys, 4px corners,
boxed white fields, a violet bell badge, and it restated `--lasuite-font-family` as Inter after the token file, so
the pages still did not set Public Sans. The record is design-system main `screens-src/frankendesk/tokens/frankendesk-v2.css`
(lane LFX, 2 Dec 2026).

## What changes (`css/token-overrides/frankendesk.css` only, plus tests)

- The `--frankendesk-workplace-*` roles take the v2 values in light and in both dark scopes (DSFR dark: ground
  `#161616`, card `#1e1e1e`, field `#242424`, line `#3a3a3a`, text `#cecece`, ink white, muted `#929292`, link and
  button `#8585f6` with `#000091` button text). The dark scopes also pin the lasuite brand ramp and the primary to
  the dark tones, since the token file pins the light ones on `:root`.
- **The tricolore seam**: `--frankendesk-workplace-band` (bleu | the hairline | rouge, three equal parts, 4px) on top
  of the bar (`#header::after`, the bar 68px with the row in the 64px under it), on top of the sign-in card, at the
  navigation's foot and over the apps menu's group divider. The "or" divider is a 1px hairline. The generic brand
  stripe tokens carry the same three colours.
- Fields: the grey fill, no box, a 2px dark underline, square (48px on the sign-in card, 40px for the search).
- Counters and the bell count are pills; the count is rouge Marianne with white 700 figures. Avatars round, bleu on
  `#e3e3fd`. Every 4px corner is square. Focus ring colour `#0a76f6`.
- `--lasuite-font-family` restated as Public Sans.

Generic: nothing in shared CSS, PHP or nextcloud-vue. Only the `frankendesk` set loads this file; kvk, zuiddrecht and
every other set are unchanged.
