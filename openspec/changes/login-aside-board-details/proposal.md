---
kind: code
---

## Why

compdiff of the KvK demo against board kvk/SignIn (1 December 2026, kvk-demo image run 46619915424)
flags the two-column login page: the panel starts at the window top instead of under the 6px band,
the figure cards and the feature block run 9px and 6px taller than drawn, the panel has no ground
of its own and no watermark, the SSO button is petrol instead of magenta, "Inloggen" is a filled
button instead of an outline one, "Inloggen met een apparaat" sits in the card instead of the
footer, the footer lacks "Storing en onderhoud", and Remember me starts ticked.

## What changes

Generic (every set with a login aside, nothing named after a set):
- The panel starts under `--thematiq-login-band-height` (default 0) and carries
  `--thematiq-login-aside-ground` (default `--color-primary-element-light`) as its colour under the
  gradient.
- The panel's watermark falls back to `--thematiq-login-aside-watermark` when the set ships no
  `<set>-emblem-grey.svg`, centred in its 520px square as an image element draws it.
- The form column's top padding adds the band height too, so the logo and title sit as drawn.
- The panel's cards read `--thematiq-login-aside-radius` (default `--border-radius-container`).
- Figure labels and captions and the feature eyebrow take the font's own line height.
- On the two-column page the device login moves to the top of the footer: js/login-copy.js draws a
  twin link there that presses the card's button; the stylesheet shows the twin and hides the card's
  button only on that page. The footer is a column with 10px between its lines, 14px text.
- A footer link without a hint closes the footer line after a middle dot.
- New login copy key `remember_default` (`on` | `off`): `off` unticks Remember me once when the
  form first shows it ticked.

KVK configuration (css/token-overrides/kvk.css, token-sets.json):
- the band height, square panel cards, the subtle accent ground, the theming logo as the watermark, a 147px logo box;
- the SSO button filled and the submit button outlined in the action colour, 50px, 18px 500, 4px;
- `footer_link_label` "Storing en onderhoud" to `/status.php`, `remember_default: off`.

Zuiddrecht and every set without an aside draw exactly as before: every new rule either reads a
variable whose default is today's value or sits under `[data-thematiq-login-aside]`, and the twin
link is hidden elsewhere.

## Decisions to confirm

- The board's "Storing en onderhoud" has no address; it points to the instance's own `/status.php`,
  which reports maintenance mode. Replace it with KVK's status page once named.
- The board source writes an 8px corner on the figure cards, but compdiff with ds=kvk measures 0
  (the kvk design system squares inline radii), as item 10 asks: kvk sets the panel radius to 0.
- The watermark is the theming logo (the seeded coloured wordmark) at 6%, not a shipped KVK file:
  thematiq does not ship KVK's logo (kvk.LICENSE.md).
