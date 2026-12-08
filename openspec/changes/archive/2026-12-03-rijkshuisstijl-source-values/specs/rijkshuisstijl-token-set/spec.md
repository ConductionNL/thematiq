## ADDED Requirements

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

### Requirement: The Lint Is The Source's Logo Size
The override layer MUST set `--nldesign-size-lint` to 48px and `--nldesign-size-lint-height` to 96px,
the source's `rhc.size.lint` by `rhc.size.2-lint` at a 16px root, in lintblauw 500.

#### Scenario: The ribbon
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN the lint tokens are read
- THEN the ribbon MUST be 48 by 96 px in `#154273`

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
