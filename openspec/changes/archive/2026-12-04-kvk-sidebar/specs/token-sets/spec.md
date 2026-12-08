## ADDED Requirements

### Requirement: The KVK Set Draws The Sidebar Of Its Board
With the KVK set active, the app navigation MUST be drawn as board kvk/Sidebar draws it: the create
button in the set's action colour at 42px, rows of 40px in 15px, the selected entry in the
primary's light tint with a primary 500 label and a straight 3px primary line on its leading edge,
count badges in the set's badge colours as 22px circles, and section labels in 12px 500 capitals.
The rules MUST live in the set's own override file and MUST read the set's tokens, no colour
literals, so that no other set's navigation changes.

#### Scenario: The create button wears the action colour
@e2e exclude Static file check: tests/vitest/kvkSidebar.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for `.app-navigation-new .button-vue` is read
- THEN its background MUST be `var(--nldesign-color-action)` and its height `42px`

#### Scenario: The selected entry has a straight primary line
@e2e exclude Static file check: tests/vitest/kvkSidebar.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for the selected navigation entry is read
- THEN its background MUST be `var(--nldesign-color-primary-light)`
- AND it MUST draw `inset 3px 0 0 var(--nldesign-color-primary)`
- AND Nextcloud's own leading bar MUST be hidden

#### Scenario: Counts are the set's badge
@e2e exclude Static file check: tests/vitest/kvkSidebar.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN the rule for the navigation's `.counter-bubble__counter` is read
- THEN its background MUST be `var(--nldesign-component-badge-background-color)`
