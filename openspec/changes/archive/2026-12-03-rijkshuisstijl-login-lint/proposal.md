# Proposal: the Rijkshuisstijl set hangs the lint on the login page only

## Why
Ruben, 2 December 2026 17:35, after the no-lint round (`rijkshuisstijl-no-lint`): "the blue bar was
fine on the login screen". The lint, the lintblauw ribbon the official Rijksoverheid mark hangs from,
comes back on the login screens only; the header and every other page stay without it, the logo at
the left on white. The logo is the `nederland-map` icon of the Rijkshuisstijl Community, the stand-in
its own Storybook uses for the Rijkslogo (16:20), not the crown: the set's logo file now carries it.

## What changes
- **`css/token-overrides/rijkshuisstijl.css`**: `:root` still sets none of the three lint tokens
  (the header hangs no ribbon). A scope for `body#body-login` and `body.guest` sets them to the
  source's Logo sizes (`rhc.size.lint` x `rhc.size.2-lint`, 48 by 96 px) in lintblauw 500 and turns
  the NL Design sheet's logo stamp white (`--nldesign-logo-filter`); both dark scopes get a login
  twin in dark lintblauw 500 with the map in the dark wit. The light workplace layout shows
  Nextcloud's guest logo above the card instead of the sheet's stamp, so a rule makes that logo box
  the lint: the lint tokens for its size and ground, the set's logo masked in
  `--nldesign-color-primary-text` at its foot. Tokens only, no colour of its own.
- **`img/logos/rijkshuisstijl.svg`**: the `nederland-map` icon (EUPL-1.2,
  `packages/components-react/icon-react/src/icon-sets/default-icons/DutchMapIcon.tsx` of
  nl-design-system/rijkshuisstijl-community) filled lintblauw 500, in place of the crown beeldmerk
  copied from rijksoverheid.nl. Same path, so `token-sets.json`, the converter and the golden files
  do not move.
- **`docs/reference/token-set-notes/rijkshuisstijl.md`** (and the generated page), `brand-identity.md`,
  `assets.md`: the logo row says map, not crown; a new row says where the lint hangs.
- **`tests/vitest/rijkshuisstijlTokenSet.spec.js`** reads the layer rule by rule: no lint tokens on
  `:root` or in the dark scopes, the three in the login scope, the dark login twin, the logo box rule,
  the map in the logo file.

## Capabilities
- `rijkshuisstijl-token-set`: "The Set Hangs No Lint" becomes "The Set Hangs The Lint On The Login
  Page Only".

## Out of scope
`theme.css` and `workplace-login.css` (shared; untouched, the set's layer carries the rule), the
RESTRICTED_LOGOS verdict in `ShellCatalogueLogos` (the set's tokens and fonts stay the Rijksoverheid's;
lifting the logo's restriction is a catalogue change of its own), the design-system boards
(ConductionNL/design-system#1327, merged).
