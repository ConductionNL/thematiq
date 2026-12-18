## ADDED Requirements

### Requirement: The set draws the start page's greeting band and ground
The `rijkshuisstijl` override layer MUST draw launchpad's greeting on a white band across the window
over the cool-grey 50 ground, as boards `rijkshuisstijl/LpToday` and `rijkshuisstijl/LpTeamLead` do,
with tokens only. Other sets MUST NOT change.

#### Scenario: The band and ground rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN launchpad's content holding a title widget MUST have the cool-grey 50 ground
- AND the title widget's grid item MUST be white with a 1px cool-grey line under it
- AND neither rule MUST write a colour literal
