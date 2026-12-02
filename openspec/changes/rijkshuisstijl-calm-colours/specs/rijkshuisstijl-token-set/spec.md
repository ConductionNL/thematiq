## ADDED Requirements

### Requirement: The Override Layer Maps The Greys Onto The Cool Grey Ramp
`css/token-overrides/rijkshuisstijl.css` MUST set, from steps of the set's own ramps: the border to
cool-grey-300, the dark border to cool-grey-500, the muted text to cool-grey-600, the darker
background and the dark placeholder to cool-grey-200, the primary wash to lintblauw 50 with hover
lintblauw 100, the error colour to rood 500 with hover rood 600. It MUST NOT introduce a colour that
is not a step of `css/tokens/rijkshuisstijl.css`.

#### Scenario: Every colour is a step of the set
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN every colour literal and every `var(--rijkshuisstijl-*)` reference in it is read
- THEN each MUST resolve to a value the generated light file declares

#### Scenario: Lines are grey, not lintblauw
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer after the generated light file
- WHEN `--nldesign-color-border` is resolved
- THEN it MUST be cool-grey-300 `#cbd5e1`, not the primary

### Requirement: The Corners Follow The Community Tokens
The override layer MUST set `--nldesign-border-radius` and `--nldesign-border-radius-small` to the
community `border-radius-sm` (2px) and `--nldesign-border-radius-large` to `border-radius-md` (4px).

#### Scenario: A card and a button
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer
- WHEN the radius tokens are read
- THEN controls MUST be 2px and cards 4px

### Requirement: Every Overridden Colour Has A Dark Counterpart That Reaches AA
For every colour the override layer sets in the light it MUST set a dark value in both dark scopes
(`prefers-color-scheme: dark` without a theme attribute, and `data-theme-dark` or `data-themes*=dark`),
from the same ramps. Text pairs MUST reach 4.5:1 and a control edge 3:1 on the dark background.

#### Scenario: Dark pairs
@e2e exclude Computed from the files: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the override layer's dark blocks
- WHEN the muted text, the error colour and the dark border are computed against `#191c1f`
- THEN the muted text and the error colour MUST reach 4.5:1 and the dark border 3:1
- AND both dark scopes MUST carry the same declarations

### Requirement: The Reference Page Carries The Mapping
`docs/reference/token-set-notes/rijkshuisstijl.md` MUST open with the heading
`## How the Rijkshuisstijl colours map onto Nextcloud` and give, per role, the palette step, the value
and the evidence from rijksoverheid.nl, MijnOverheid or MijnBureau.

#### Scenario: The note exists
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the notes directory
- WHEN the set's note is read
- THEN it MUST contain the heading
