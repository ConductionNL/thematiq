## Context

The generated light file (`css/tokens/rijkshuisstijl.css`) is the converter's reading of the community
tokens; the override layer is the hand layer after it. The calm-colours change put the layer in place
and took its values from rijksoverheid.nl, MijnOverheid and MijnBureau. This change keeps the layer
and replaces every value that differs from the NL Design System source.

## Decisions

- **Source over site, except the corners.** Where rijksoverheid.nl and the community tokens differ
  (the field edge, the link colour, focus style), the tokens win; the site's value is written in the
  note. The corners are the one exception: the Rijkshuisstijl does not use rounded corners, so every
  radius token is `border-radius-none`, as the live site draws it, not the community's 4px and 2px.
- **Pixels for the lint.** The source sizes the ribbon in rem (3rem by 6rem). Nextcloud's root is
  15px, so the layer writes 48px and 96px, the source's size at its own 16px root.
- **The dark block names Nextcloud's ground.** The source's dark mode makes the document ground
  `#000000`. The generated dark file sets `#191c1f`; the override outranks it with `:root body`
  selectors and sets the source's value, so every contrast in the block is computed against `#000000`.
- **Error hover in the dark** stays rood-dark 500: the dark ramp has no 600.
- **Headings** are not in this layer: the nldesign look leaves heading weights to Nextcloud. The
  source's 700 is applied where the boards draw them (design-system).

## Verification

- vitest `tests/vitest/rijkshuisstijlTokenSet.spec.js`: every colour a step of the set, the roles,
  the lint, the corners, AA in the light and in both dark scopes against the block's own ground.
- `npm run lint`, stylelint on the layer, `npm run audit:token-sets -- --check`.
- phpunit `tests/Unit/RijkshuisstijlTokenSetTest.php` (the generated file is untouched).
