# Proposal: the Rijkshuisstijl set hangs no lint

## Why
The brand decision of 2 December 2026 (Ruben, after reviewing the live boards): no blue lint or
ribbon anywhere in the rijkshuisstijl set, not 48 by 96 px and not 40 by 80 px. The logo stands
at the left of the header row, with the organisation and the app name beside it, as in every
other set. The NL Design System source agrees more than it seemed: its Logo component draws the
image area on a white ground (`rhc.logo.image.background-color` = wit) with the `nederland-map`
icon in lintblauw as the stand-in for the Rijkslogo; the lintblauw ribbon is a token its
documentation leaves to the Rijksoverheid itself, whose logo may not be used outside official
media anyway.

## What changes
- **`css/token-overrides/rijkshuisstijl.css`** no longer sets `--nldesign-color-logo-background`,
  `--nldesign-size-lint` and `--nldesign-size-lint-height`, in the light or in the dark. The three
  tokens keep the nldesign defaults (transparent, 0px, 0px), which is the state every other set is
  in: `theme.css` draws the lint pseudo-elements at 0px and leaves the header logo in core's own
  geometry at the left.
- **`docs/reference/token-set-notes/rijkshuisstijl.md`** and the generated reference page say the
  set hangs no lint and why.
- **`tests/vitest/rijkshuisstijlTokenSet.spec.js`** refuses the three tokens in both blocks.
- Everything else from `rijkshuisstijl-source-values` stays: the source's greys and blues, the
  square corners, the dark ramps.

## Capabilities
- `rijkshuisstijl-token-set`: the requirement "The Lint Is The Source's Logo Size" is removed and
  replaced by "The Set Hangs No Lint".
- `css-architecture`: the scenario "Rijkshuisstijl lint tokens" no longer describes the set; the
  lint tokens stay an option any set may set, and the rijkshuisstijl set does not.

## Out of scope
The logo file of the set (`img/logos/rijkshuisstijl.svg`, the real beeldmerk behind the
RESTRICTED_LOGOS gate) and `theme.css`, whose lint rules stay for sets that want a ribbon. The
design-system boards change in their own PR (ConductionNL/design-system).
