## ADDED Requirements

### Requirement: The set draws data tables as the source's table
The `rijkshuisstijl` override layer MUST draw nextcloud-vue's `CnDataTable` head and cells as boards
`rijkshuisstijl/LpTeamLead` and `rijkshuisstijl/DqKamervragen` do, with tokens only. Other sets MUST
NOT change.

#### Scenario: The table head and cell rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN a visible table head cell MUST be 16px bold with a 2px cool-grey rule under it and no fill
- AND a body cell MUST be 16px, padded 12px, with a 1px cool-grey rule under it
- AND neither rule MUST write a colour literal
