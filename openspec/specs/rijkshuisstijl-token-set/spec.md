# rijkshuisstijl-token-set Specification

## Purpose
What the Rijkshuisstijl example set (`rijkshuisstijl`) declares beyond its generated token file, through `css/token-overrides/rijkshuisstijl.css`: the NL Design System source's values for greys, blues, corners and dark ramps, and the lint on the login page only.

## Requirements

### Requirement: The Override Layer Carries The Source's Values
`css/token-overrides/rijkshuisstijl.css` MUST set, from steps of the set's own ramps, the values the
NL Design System source gives each role: the border to cool-grey-300, the dark border (a field's
edge) to lintblauw 500, the muted text to cool-grey-700, the darker background and the dark
placeholder to cool-grey-200, the primary wash to lintblauw 50 with hover lintblauw 100, the error
colour to rood 500 with hover rood 600. It MUST NOT introduce a colour that is not a step of
`css/tokens/rijkshuisstijl.css`.

#### Scenario: Every colour is a step of the set
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN every colour literal and every `var(--rijkshuisstijl-*)` reference in it is read
- THEN each MUST resolve to a value the generated light file declares

#### Scenario: A text field's edge is the accent
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer after the generated light file
- WHEN `--nldesign-color-border-dark` is resolved
- THEN it MUST be lintblauw 500 `#154273`, the source's `utrecht.textbox.border-color`

### Requirement: The Corners Are Square
The override layer MUST set `--nldesign-border-radius`, `--nldesign-border-radius-large` and
`--nldesign-border-radius-small` to the community `border-radius-none` (0px): the Rijkshuisstijl does
not use rounded corners, and the community's `border-radius-md` (4px) and `border-radius-sm` (2px)
are not used.

#### Scenario: A button, a field, a card and a badge
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN the radius tokens are read
- THEN each MUST resolve to 0px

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

### Requirement: The Dark Block Takes The Source's Dark Ramps
For every colour the override layer sets in the light it MUST set, in both dark scopes
(`prefers-color-scheme: dark` without a theme attribute, and `data-theme-dark` or `data-themes*=dark`),
the source's dark twin, and it MUST set the ground to the source's dark wit `#000000`. Text pairs MUST
reach 4.5:1 and a control edge 3:1 on that ground.

#### Scenario: Dark pairs
@e2e exclude Computed from the files: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer's dark blocks
- WHEN the text, the muted text, the link, the primary, the error colour and the dark border are computed against the block's ground
- THEN the text pairs MUST reach 4.5:1 and the dark border 3:1
- AND both dark scopes MUST carry the same declarations

### Requirement: The Reference Page Names The Source Token Per Role
`docs/reference/token-set-notes/rijkshuisstijl.md` MUST open with the heading
`## How the Rijkshuisstijl colours map onto Nextcloud` and give, per role, the source token, the
palette step and the value.

#### Scenario: The note exists
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the notes directory
- WHEN the set's note is read
- THEN it MUST contain the heading
