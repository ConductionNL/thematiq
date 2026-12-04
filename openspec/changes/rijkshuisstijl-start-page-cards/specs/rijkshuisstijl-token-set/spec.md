## ADDED Requirements

### Requirement: The set draws the start pages' cards
The `rijkshuisstijl` override layer MUST draw launchpad's start pages as boards
`rijkshuisstijl/LpToday` and `LpTeamLead` do, with tokens only: a 1280px column, widget cards
square with a hairline and no shadow, card titles 24px bold in the primary, the greeting 40px in
the primary. Other sets MUST NOT change.

#### Scenario: The card rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN every widget and launchpad rule MUST write no colour literal and no rounded corner
- AND the card title MUST be 24px in the primary
