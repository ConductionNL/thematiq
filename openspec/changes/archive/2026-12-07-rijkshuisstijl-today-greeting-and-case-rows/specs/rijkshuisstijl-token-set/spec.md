## ADDED Requirements

### Requirement: The set draws the start page's greeting line and case rows
The `rijkshuisstijl` override layer MUST draw launchpad's greeting summary line and the
assigned-cases rows as board `rijkshuisstijl/LpToday` does, with tokens only. Other sets MUST NOT
change.

#### Scenario: The greeting line and case row rules
@e2e exclude Static file check: Vitest tests/vitest/rijkshuisstijlTokenSet.spec.js
- GIVEN the set's override layer
- THEN the greeting's summary line MUST be 20px at weight 400
- AND an assigned-cases row MUST be padded 12px top and bottom with the set's hairline on top
- AND neither rule MUST write a colour literal
