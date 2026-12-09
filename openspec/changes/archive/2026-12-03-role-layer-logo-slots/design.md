## Context

`scripts/lib/partial-role-fill.mjs` fills a converted set with the role layer's component tokens
it does not declare, re-pointing the colour ramp and leaving out every token that would carry a
colour the upstream does not publish. A logo slot carries no colour, so the role layer's inline
VNG image passed through to every converted set. Nothing in the fill or the gate noticed, because
an inline image is not a colour and the slots are read only by public pages.

## Decisions

- **Fix the source, not the 45 copies.** The role layer's slots become references to
  `--nldesign-logo-url`, which every set with a logo declares and the dark variant already
  overrides with the dark logo. The 45 sets are rewritten to the same three lines by hand, which is
  byte-for-byte what `partialRoleFill()` now emits, so the next sync changes nothing.
- **The footer prefers the light mark the page names.** The footer band is dark; the bridge reads
  `--nldesign-logo-inverse-url` first and the set's logo second. The role layer follows the bridge
  but declares no inverse of its own: the fill never copies an `--nldesign-*` name, so a value in
  `vng.css` would reach only the VNG set while every filled set kept a reference to a name it does
  not declare, which `tests/vitest/rotterdamBrandSet.spec.js` counts as new dangling debt.
- **A set without a logo shows none.** `none` is the explicit fallback, so a slot never inherits a
  foreign image through a missing custom property. 32 converted sets ship no logo and now draw
  nothing in those slots.
- **An inline payload stays allowed when it is the set's own.** The rule the test holds is that
  a payload in a logo slot may not be shared between sets; a set may still inline its own mark.

## Verification

`tests/vitest/roleLayerLogoSlots.spec.js` resolves the slots from the files for amsterdam, zwolle,
vng and kvk, checks that no shipped set shares an inline logo payload with another, and runs
`partialRoleFill()` over an empty declared set. The token-set gate (`bash scripts/token-set-gate.sh`)
regenerates the dark variants and the token reference pages and runs the shipped token-set tests.
