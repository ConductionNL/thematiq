## MODIFIED Requirements

### Requirement: The Set Hangs The Lint On The Login Page Only
`css/token-overrides/rijkshuisstijl.css` MUST NOT set `--nldesign-color-logo-background`,
`--nldesign-size-lint`, `--nldesign-size-lint-height` or `--nldesign-logo-filter` on `:root` or in
either dark scope, so the header shows the logo at the left of the header row on the white ground, as
every other set does. Inside `body#body-login` and `body.guest` the layer MUST set the three lint
tokens to the source's Logo sizes, 48px by 96px, in lintblauw 500, and MUST turn the NL Design
sheet's logo stamp white with `--nldesign-logo-filter: brightness(0) invert(1)`; both dark scopes
MUST carry a login twin with the ribbon in dark lintblauw 500 (`#6492c9`) and the stamp in the dark
wit (`brightness(0)`). For the light workplace layout the layer MUST draw the guest logo box
(`#header.header-guest .logo`) as the lint, sized and coloured by the lint tokens, with the set's
logo masked in `--nldesign-color-primary-text` at its foot. The set's logo file
`img/logos/rijkshuisstijl.svg` MUST be the `nederland-map` icon of the Rijkshuisstijl Community
(EUPL-1.2), not the Rijkslogo.

#### Scenario: No ribbon tokens in the header
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN the declarations of the `:root` block and of both dark scopes are read
- THEN none of them MUST be `--nldesign-color-logo-background`, `--nldesign-size-lint`, `--nldesign-size-lint-height` or `--nldesign-logo-filter`

#### Scenario: The ribbon tokens on the login page
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN the rule for `:root body#body-login, :root body.guest` is read
- THEN it MUST set `--nldesign-color-logo-background` to lintblauw 500, `--nldesign-size-lint` to `48px`, `--nldesign-size-lint-height` to `96px` and `--nldesign-logo-filter` to `brightness(0) invert(1)`, and nothing else
- AND each dark scope MUST have a login twin setting `--nldesign-color-logo-background` to `#6492c9` and `--nldesign-logo-filter` to `brightness(0)`

#### Scenario: The login page
- GIVEN a Nextcloud with the rijkshuisstijl set active
- WHEN the login page renders, with the NL Design sheet alone or with the light workplace layout
- THEN a 48 by 96 px lintblauw ribbon MUST hang from the top of the form column with the map of the Netherlands in white at its foot
- AND in the dark the ribbon MUST be `#6492c9` with the map in black

#### Scenario: The header
- GIVEN a Nextcloud with the rijkshuisstijl set active
- WHEN the header renders
- THEN no coloured strip MUST appear behind or beside the logo, in the light or in the dark
- AND the logo MUST be the map of the Netherlands at the left of the header in core's own geometry
