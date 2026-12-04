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

#### Scenario: The start page runs flush under the bar
- GIVEN the rijkshuisstijl set on a workplace page
- THEN the content MUST NOT float as a card: no margin from the window, no rounded corner
- AND a launchpad section heading MUST be 24px bold in lintblauw

#### Scenario: A row's next action reads as a link
- GIVEN a launchpad table with a next-action column (Termijnen in gevaar)
- THEN each row's action MUST read as bold 14px lintblauw words, with no edge and no ground
