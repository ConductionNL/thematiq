## ADDED Requirements

### Requirement: A set can move the apps menu sideways
The apps menu MUST open at Nextcloud's place unless the active set declares `--thematiq-app-menu-shift-x`; then the panel MUST move by that length, the popover's own placement unchanged.

#### Scenario: Default place
@e2e exclude Static file check: tests/vitest/appMenuShift.spec.js reads the sheets
- GIVEN a set that declares no `--thematiq-app-menu-shift-x`
- WHEN the apps menu opens
- THEN it MUST open where Nextcloud places it

#### Scenario: KVK opens the menu where board kvk/AppMenu draws it
@e2e exclude Static file check: tests/vitest/appMenuShift.spec.js reads the sheets
- GIVEN the `kvk` set
- WHEN the apps menu opens
- THEN the panel MUST move 41px to the start and the brand block MUST end at its caption
