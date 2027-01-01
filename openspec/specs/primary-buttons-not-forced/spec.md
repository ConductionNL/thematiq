# primary-buttons-not-forced Specification

## Purpose
The primary button's ground, label, hover and border come from the set's tokens through the variables Nextcloud's buttons read, already declared per variant in component-scopes.css; the forced primary rule and its hover rule go. Created by change `primary-buttons-not-forced` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: The primary button and the button padding are not forced.

## Requirements

### Requirement: The primary button and the button padding are not forced

The nldesign layer (`css/systems/nldesign/theme.css` and `element-overrides.css`) SHALL NOT force an enabled primary
button's ground, label colour, border colour, weight or corner, nor any button's padding, with `!important`; the primary
tokens SHALL reach the button through the Nextcloud variables it reads, and its label spans through
`--nldesign-color-on-surface`. Three exceptions are named, and the vitest case skips exactly those selectors: the
disabled state, the login page (core's own page, styled by core's login sheet), and the navigation create button's opt-in
sizing under `--thematiq-nav-new-sized`, which must outrank the shell canon's own `!important` rules.

#### Scenario: An app draws its own primary button

@e2e tests/e2e/spec-coverage/nldesign-rules-not-forced.spec.ts
- **GIVEN** an app rule more specific than the theme's that sets its primary button's padding
- **THEN** that padding shows
- @e2e exclude covered by tests/vitest/buttonPaddingNotForced.spec.js::forces no button padding with !important, except the shell navigation toggle and tests/vitest/primaryButtonsNotForced.spec.js::forces no button padding (vitest)

#### Scenario: An app draws its own primary button label and border

@e2e tests/e2e/spec-coverage/nldesign-rules-not-forced.spec.ts
- **GIVEN** an app rule more specific than the theme's that sets its primary button's label colour or border
- **THEN** that label colour and border show, because no theme rule forces them with `!important`
- @e2e exclude covered by tests/vitest/primaryButtonsNotForced.spec.js::forces no ground, label, border, weight or corner on an enabled primary button (vitest)
