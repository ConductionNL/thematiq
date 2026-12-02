---
kind: code
---

## Why

Ruben, 2 December 2026, after the calm-colours pass: "These designs don't look like the Rijkshuisstijl
from NL Design System. Do more research into the branding of the Rijksoverheid and copy it very
closely." The source of truth is `github.com/nl-design-system/rijkshuisstijl-community`
(design-tokens 18.1.1, components-css 19.0.0). Read against it, the calm-colours layer approximated
three things from rijksoverheid.nl where the source says otherwise: the lint at 40 by 80 px (the
source's Logo component is 3rem by 6rem, 48 by 96), a text field's edge in cool-grey-500 (the source
draws it in the accent, lintblauw 500), controls at 2px (the Rijkshuisstijl draws every corner
square), secondary text cool-grey-600 (the source's subtle text is cool-grey-700),
and a dark mode derived from the light file where the source swaps every ramp for its dark twin.

## What changes

- **`css/token-overrides/rijkshuisstijl.css`** carries the source's values: lint 48 by 96 px in
  lintblauw 500, field edge lintblauw 500, hairlines cool-grey-300, secondary text cool-grey-700,
  washes lintblauw 50 and 100, hover ground cool-grey-200, error rood 500 and 600, every corner
  square (border-radius none). The dark block takes the source's dark ramps: ground and header `#000000` (dark wit),
  text `#d2def9`, primary and lint `#6492c9`, links `#4597cd`, hairlines `#272f38`, secondary text
  `#9fafc7`, error `#f34c3b`.
- **`docs/reference/token-set-notes/rijkshuisstijl.md`** names, per role, the source token the value
  comes from, and keeps rijksoverheid.nl's differing values on record (gray-500 fields, hemelblauw
  links; on the corners the site's square style is the one followed).
- **`tests/vitest/rijkshuisstijlTokenSet.spec.js`** pins the new values and reads the dark ground from
  the block instead of assuming `#191c1f`.
- Only the `rijkshuisstijl` files change. kvk, zuiddrecht, frankendesk and every other set are untouched.

## Capabilities

### New capabilities
- `rijkshuisstijl-token-set`: what the Rijkshuisstijl example set declares beyond the generated file,
  now the source's values (supersedes the calm-colours change's delta of the same name).

### Modified capabilities
- `css-architecture`: the Rijkshuisstijl lint is 48 by 96 px, the source's `rhc.size.lint` by
  `rhc.size.2-lint`.

## Decisions to confirm

- Corners: square everywhere (`--rijkshuisstijl-border-radius-none`), decided 2 December 2026: the
  Rijkshuisstijl does not use rounded corners, as rijksoverheid.nl draws it. The community tokens'
  4px on buttons, fields, cards and alerts and 2px on badges are not used.
- The dark ground is the source's `#000000`, not Nextcloud's `#191c1f`.

## Out of scope

- The Rijkslogo and the Rijksoverheid fonts: reserved for the central government, the set carries
  neither; the source ships none either.
- Re-converting the generated light file to 18.1.1: its resolved colours, sizes and radii did not
  change (11 of 1989 shared tokens moved, none in this set's use).
